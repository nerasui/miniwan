import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000'

export default function QuizScores() {
  const { shareId } = useParams()
  const [scores, setScores] = useState([])
  const [msg, setMsg] = useState('')

  useEffect(()=>{
    const token = localStorage.getItem('token')
    if (!token) { setMsg('Login as the owner to view scores'); return }
    fetch(API_BASE + '/api/quizzes/' + shareId + '/scores', { headers: { Authorization: 'Bearer ' + token } })
      .then(async r => {
        const j = await r.json()
        if (!r.ok) { setMsg(j.error || 'error'); return }
        setScores(j.scores)
      })
      .catch(()=>setMsg('error'))
  }, [shareId])

  return (
    <div>
      <h3>Scores for {shareId}</h3>
      {msg && <div style={{ color: 'red' }}>{msg}</div>}
      <ul>
        {scores.map(s => <li key={s.id}>{s.created_at} — {s.username || s.taker_name || 'anonymous'} — {s.score}</li>)}
      </ul>
    </div>
  )
}
