import React, { useState } from 'react'
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000'

export default function Register() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    const res = await fetch(API_BASE + '/api/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    })
    const j = await res.json()
    if (!res.ok) {
      setMsg(j.error || 'error')
      return
    }
    localStorage.setItem('token', j.token)
    setMsg('Registered and logged in')
    window.location.assign('/')
  }

  return (
    <div>
      <h3>Register</h3>
      <form onSubmit={onSubmit}>
        <div><input placeholder="username" value={username} onChange={e=>setUsername(e.target.value)} /></div>
        <div><input placeholder="password" type="password" value={password} onChange={e=>setPassword(e.target.value)} /></div>
        <button>Register</button>
      </form>
      <div style={{ color: 'red' }}>{msg}</div>
    </div>
  )
}
