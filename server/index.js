// server/index.js
const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');

require('dotenv').config();

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const REQUIRE_AUTH_TO_SUBMIT = (process.env.REQUIRE_AUTH_TO_SUBMIT || 'false') === 'true';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const app = express();
app.use(cors());
app.use(express.json());

async function query(sql, params) {
  const res = await pool.query(sql, params);
  return res;
}

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: 'Missing auth token' });
  const token = auth.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

/* --- Auth --- */
app.post('/api/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'username/password required' });
  const hash = await bcrypt.hash(password, 10);
  try {
    const result = await query('INSERT INTO users (username, password_hash) VALUES ($1,$2) RETURNING id, username', [username, hash]);
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, username: user.username } });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'username taken' });
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const r = await query('SELECT id, username, password_hash FROM users WHERE username = $1', [username]);
  const user = r.rows[0];
  if (!user) return res.status(401).json({ error: 'invalid credentials' });
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'invalid credentials' });
  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, username: user.username } });
});

/* --- Create quiz (auth required) --- */
app.post('/api/quizzes', authMiddleware, async (req, res) => {
  const { title, questions } = req.body;
  if (!title || !Array.isArray(questions)) return res.status(400).json({ error: 'invalid payload' });
  const shareId = uuidv4().split('-')[0];
  try {
    await pool.query('BEGIN');
    const quizRes = await query(
      'INSERT INTO quizzes (owner_user_id, title, share_id) VALUES ($1,$2,$3) RETURNING id, share_id',
      [req.user.id, title, shareId]
    );
    const quizId = quizRes.rows[0].id;
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const qRes = await query('INSERT INTO questions (quiz_id, text, question_order) VALUES ($1,$2,$3) RETURNING id', [quizId, q.text, i]);
      const qId = qRes.rows[0].id;
      for (const choice of q.choices) {
        await query('INSERT INTO choices (question_id, text, is_correct) VALUES ($1,$2,$3)', [qId, choice.text, !!choice.is_correct]);
      }
    }
    await pool.query('COMMIT');
    res.json({ share_id: shareId, url: `/q/${shareId}` });
  } catch (e) {
    await pool.query('ROLLBACK');
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
});

/* --- Public: fetch quiz by share_id (no is_correct returned) --- */
app.get('/api/quizzes/:share_id', async (req, res) => {
  const { share_id } = req.params;
  const quizRes = await query('SELECT id, title FROM quizzes WHERE share_id = $1', [share_id]);
  const quiz = quizRes.rows[0];
  if (!quiz) return res.status(404).json({ error: 'quiz not found' });

  const questionsRes = await query('SELECT id, text, question_order FROM questions WHERE quiz_id = $1 ORDER BY question_order', [quiz.id]);
  const questions = [];
  for (const q of questionsRes.rows) {
    const choicesRes = await query('SELECT id, text FROM choices WHERE question_id = $1', [q.id]);
    questions.push({ id: q.id, text: q.text, choices: choicesRes.rows });
  }
  res.json({ id: quiz.id, title: quiz.title, questions });
});

/* --- Submit answers (auth optional, can be required via env) --- */
app.post('/api/quizzes/:share_id/submit', async (req, res) => {
  const { share_id } = req.params;
  const { answers, taker_name } = req.body;
  if (!Array.isArray(answers)) return res.status(400).json({ error: 'answers required' });

  // If submission requires auth globally
  let taker_user_id = null;
  const auth = req.headers.authorization;
  if (auth) {
    try {
      const token = auth.split(' ')[1];
      const payload = jwt.verify(token, JWT_SECRET);
      taker_user_id = payload.id;
    } catch (e) {
      // invalid token => treat as anonymous
    }
  }

  if (REQUIRE_AUTH_TO_SUBMIT && !taker_user_id) {
    return res.status(401).json({ error: 'login required to submit this quiz' });
  }

  const quizRes = await query('SELECT id FROM quizzes WHERE share_id = $1', [share_id]);
  const quiz = quizRes.rows[0];
  if (!quiz) return res.status(404).json({ error: 'quiz not found' });

  // Score answers
  let score = 0;
  for (const a of answers) {
    if (!a.question_id || !a.choice_id) continue;
    const cRes = await query('SELECT is_correct FROM choices WHERE id = $1 AND question_id = $2', [a.choice_id, a.question_id]);
    const c = cRes.rows[0];
    if (c && c.is_correct) score += 1;
  }

  try {
    await pool.query('BEGIN');
    const subRes = await query(
      'INSERT INTO submissions (quiz_id, taker_user_id, taker_name, score) VALUES ($1,$2,$3,$4) RETURNING id, created_at',
      [quiz.id, taker_user_id, taker_name || null, score]
    );
    const submission_id = subRes.rows[0].id;
    for (const a of answers) {
      if (!a.question_id || !a.choice_id) continue;
      await query('INSERT INTO submission_answers (submission_id, question_id, choice_id) VALUES ($1,$2,$3)', [submission_id, a.question_id, a.choice_id]);
    }
    await pool.query('COMMIT');
    res.json({ submission_id, score });
  } catch (e) {
    await pool.query('ROLLBACK');
    console.error(e);
    res.status(500).json({ error: 'server error' });
  }
});

/* --- Owner-only: list scores for a quiz --- */
app.get('/api/quizzes/:share_id/scores', authMiddleware, async (req, res) => {
  const { share_id } = req.params;
  const qRes = await query('SELECT id, owner_user_id FROM quizzes WHERE share_id = $1', [share_id]);
  const quiz = qRes.rows[0];
  if (!quiz) return res.status(404).json({ error: 'not found' });
  if (quiz.owner_user_id !== req.user.id) return res.status(403).json({ error: 'forbidden' });

  const scoresRes = await query(
    `SELECT s.id, s.taker_user_id, s.taker_name, s.score, s.created_at, u.username
     FROM submissions s
     LEFT JOIN users u ON s.taker_user_id = u.id
     WHERE s.quiz_id = $1
     ORDER BY s.created_at DESC`,
    [quiz.id]
  );
  res.json({ scores: scoresRes.rows });
});

app.get('/api/me', authMiddleware, async (req, res) => {
  res.json({ id: req.user.id, username: req.user.username });
});

app.listen(PORT, () => {
  console.log('Server listening on', PORT, 'RequireAuthToSubmit=', REQUIRE_AUTH_TO_SUBMIT);
});
