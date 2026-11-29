import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { GraduationCap, Mail, Lock, ArrowRight } from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { interpretarError } from '../services/errores'
import ErrorMessage from '../components/ErrorMessage'
import './Auth.css'

function obtenerRutaSegura(desde) {
  if (typeof desde !== 'string') return null
  if (!desde.startsWith('/') || desde.startsWith('//')) return null
  if (desde.includes('\\')) return null
  if (desde === '/login' || desde === '/registro') return null
  return desde
}

function Login() {
  const { iniciarSesion, autenticado, usuario, cargando } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formulario, setFormulario] = useState({ email: '', password: '' })
  const [errorInfo, setErrorInfo] = useState(null)
  const [enviando, setEnviando] = useState(false)

  const sesionExpirada = Boolean(location.state?.sesionExpirada)
  const rutaSegura = obtenerRutaSegura(location.state?.desde)
  const destinoInicial = rutaSegura || (usuario?.rol === 'instructor' ? '/instructor' : '/')

  if (cargando) return <div className="auth-loading">Cargando...</div>
  if (autenticado) return <Navigate to={destinoInicial} replace />

  const handleChange = (e) => {
    setFormulario({ ...formulario, [e.target.name]: e.target.value })
    setErrorInfo(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorInfo(null)
    setEnviando(true)

    try {
      const data = await iniciarSesion(formulario)
      const destino = rutaSegura || (data.usuario.rol === 'instructor' ? '/instructor' : '/')
      navigate(destino, { replace: true })
    } catch (err) {
      setErrorInfo(interpretarError(err, 'login'))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="auth-page container-fluid">
      <section className="auth-card w-100">
        <Link to="/" className="auth-brand">
          <GraduationCap size={30} />
          <span>MiniAula</span>
        </Link>
        <div className="auth-heading">
          <h1>Bienvenido de nuevo</h1>
          <p>Ingresa a tu cuenta para continuar aprendiendo.</p>
        </div>
        {sesionExpirada && (
          <div className="auth-aviso" role="status">
            Tu sesión expiró. Inicia sesión nuevamente.
          </div>
        )}
        <form onSubmit={handleSubmit} className="auth-form">
          <ErrorMessage {...errorInfo} variante="auth" />

          <label htmlFor="email">Correo electrónico</label>
          <div className="auth-input">
            <Mail size={19} />
            <input id="email" name="email" type="email" className="form-control" placeholder="nombre@correo.com" value={formulario.email} onChange={handleChange} required />
          </div>
          <label htmlFor="password">Contraseña</label>
          <div className="auth-input">
            <Lock size={19} />
            <input id="password" name="password" type="password" className="form-control" placeholder="Ingresa tu contraseña" value={formulario.password} onChange={handleChange} required />
          </div>
          <button className="auth-submit" type="submit" disabled={enviando}>
            {enviando ? 'Ingresando...' : 'Iniciar sesión'}
            {!enviando && <ArrowRight size={18} />}
          </button>
        </form>
        <p className="auth-switch">¿Todavía no tienes cuenta? <Link to="/registro">Regístrate</Link></p>
      </section>
      <aside className="auth-aside">
        <div className="auth-aside-content">
          <GraduationCap size={58} strokeWidth={1.3} />
          <h2>Aprender abre nuevas posibilidades</h2>
          <p>Explora tus cursos, aprende a tu ritmo y descubre todo lo que puedes lograr.</p>
        </div>
      </aside>
    </main>
  )
}

export default Login
