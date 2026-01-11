import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000'

export default function TakeQuiz() {
  const { shareId } = useParams()
  const [quiz, setQuiz] = useState(null)
  const [answers, setAnswers] = useState({})
  const [msg, setMsg] = useState('')
  const [score, setScore] = useState(null)

  useEffect(()=>{
    fetch(API_BASE + '/api/quizzes/' + shareId).then(r=>r.json()).then(setQuiz).catch(()=>setQuiz(null))
  }, [shareId])

  function choose(questionId, choiceId) {
    setAnswers(a => ({ ...a, [questionId]: choiceId }))
  }

  async function submit() {
    const token = localStorage.getItem('token')
    const payload = {
      answers: Object.entries(answers).map(([qId, cId]) => ({ question_id: qId, choice_id: cId })),
      taker_name: null
    }
    const res = await fetch(API_BASE + '/api/quizzes/' + shareId + '/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify(payload)
    })
    const j = await res.json()
    if (!res.ok) { setMsg(j.error || 'error'); return }
    setScore(j.score)
    setMsg('Submitted! Score: ' + j.score)
  }

  if (!quiz) return <div>Loading or quiz not found</div>

  return (
    <div>
      <h3>{quiz.title}</h3>
      <div>
        {quiz.questions.map(q => (
          <div key={q.id} style={{ marginBottom: 10 }}>
            <div><strong>{q.text}</strong></div>
            <div>
              {q.choices.map(c => (
                <div key={c.id}>
                  <label>
                    <input type="radio" name={q.id} checked={answers[q.id] == c.id} onChange={()=>choose(q.id, c.id)} />
                    {c.text}
                  </label>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <button onClick={submit}>Submit</button>
      <div style={{ color: 'green' }}>{msg}</div>
      {score !== null ? <div>Your score: {score}</div> : null}
      <div style={{ marginTop: 12 }}>
        <Link to={`/q/${shareId}/scores`}>View scores (owners only)</Link>
      </div>
    </div>
  )
}
