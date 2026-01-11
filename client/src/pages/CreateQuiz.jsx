import React, { useState } from 'react'
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000'

function blankQuestion() {
  return { text: '', choices: [{ text: '', is_correct: false }, { text: '', is_correct: false }] }
}

export default function CreateQuiz() {
  const [title, setTitle] = useState('')
  const [questions, setQuestions] = useState([blankQuestion()])
  const [msg, setMsg] = useState('')

  function updateQuestion(i, next) {
    const arr = questions.slice()
    arr[i] = { ...arr[i], ...next }
    setQuestions(arr)
  }

  function addChoice(qi) {
    const arr = questions.slice()
    arr[qi].choices.push({ text: '', is_correct: false })
    setQuestions(arr)
  }
  function addQuestion() { setQuestions(q=>[...q, blankQuestion()]) }

  async function submit(e) {
    e.preventDefault()
    const token = localStorage.getItem('token')
    if (!token) { setMsg('Login required to create a quiz'); return }
    const res = await fetch(API_BASE + '/api/quizzes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ title, questions })
    })
    const j = await res.json()
    if (!res.ok) { setMsg(j.error || 'error'); return }
    setMsg('Created! Share ID: ' + j.share_id + ' — open /q/' + j.share_id)
  }

  return (
    <div>
      <h3>Create Quiz</h3>
      <form onSubmit={submit}>
        <div>
          <input placeholder="Quiz title" value={title} onChange={e=>setTitle(e.target.value)} />
        </div>
        {questions.map((q, i) => (
          <div key={i} style={{ border: '1px solid #ddd', padding: 8, marginTop: 8 }}>
            <div>Question {i+1}</div>
            <div><input placeholder="Question text" value={q.text} onChange={e=>updateQuestion(i, { text: e.target.value })} /></div>
            <div>
              {q.choices.map((c, ci) => (
                <div key={ci}>
                  <input placeholder="Choice text" value={c.text} onChange={e=>{
                    const arr = questions.slice()
                    arr[i].choices[ci].text = e.target.value
                    setQuestions(arr)
                  }} />
                  <label>
                    <input type="checkbox" checked={c.is_correct} onChange={e=>{
                      const arr = questions.slice()
                      arr[i].choices[ci].is_correct = e.target.checked
                      setQuestions(arr)
                    }} /> correct
                  </label>
                </div>
              ))}
              <button type="button" onClick={()=>addChoice(i)}>Add choice</button>
            </div>
          </div>
        ))}
        <div style={{ marginTop: 10 }}>
          <button type="button" onClick={addQuestion}>Add Question</button>
          <button type="submit">Create Quiz</button>
        </div>
      </form>
      <div style={{ color: 'green' }}>{msg}</div>
    </div>
  )
}
