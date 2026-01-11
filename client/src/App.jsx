import React from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import Home from './pages/Home'
import Register from './pages/Register'
import Login from './pages/Login'
import CreateQuiz from './pages/CreateQuiz'
import TakeQuiz from './pages/TakeQuiz'
import QuizScores from './pages/QuizScores'
import useAuth from './utils/useAuth'

export default function App() {
  const { user, logout } = useAuth()

  return (
    <div style={{ padding: 20 }}>
      <header style={{ marginBottom: 20 }}>
        <Link to="/">Home</Link> |{' '}
        {user ? <>
          <Link to="/create">Create Quiz</Link> |{' '}
          <button onClick={logout}>Logout ({user.username})</button>
        </> : <>
          <Link to="/register">Register</Link> | <Link to="/login">Login</Link>
        </>}
      </header>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/create" element={<CreateQuiz />} />
        <Route path="/q/:shareId" element={<TakeQuiz />} />
        <Route path="/q/:shareId/scores" element={<QuizScores />} />
      </Routes>
    </div>
  )
}
