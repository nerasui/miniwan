import { useState, useEffect } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000'

export default function useAuth() {
  const [user, setUser] = useState(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return
    fetch(API_BASE + '/api/me', { headers: { Authorization: 'Bearer ' + token } })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(setUser)
      .catch(() => {
        localStorage.removeItem('token')
        setUser(null)
      })
  }, [])

  function save(token, user) {
    localStorage.setItem('token', token)
    setUser(user)
  }
  function logout() {
    localStorage.removeItem('token')
    setUser(null)
  }
  return { user, save, logout }
}
