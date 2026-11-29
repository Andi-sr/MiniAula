import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { configurarManejadorSesionExpirada } from '../services/api'
import {
  consultarSesion,
  iniciarSesionUsuario,
  registrarUsuario
} from '../services/auth.service'
import { esSesionExpirada } from '../services/errores'
import { actualizarMiPerfil } from '../services/usuario.service'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(
    () => Boolean(localStorage.getItem('token'))
  )
  const sesionSolicitada = useRef(false)
  const sesionExpiradaRef = useRef(false)
  const location = useLocation()
  const navigate = useNavigate()
  const ubicacionRef = useRef(location)

  useEffect(() => {
    ubicacionRef.current = location
  }, [location])

  const limpiarDatosSesion = useCallback(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('usuario')
    setUsuario(null)
    setCargando(false)
  }, [])

  useEffect(() => {
    configurarManejadorSesionExpirada(() => {
      if (sesionExpiradaRef.current) return

      sesionExpiradaRef.current = true
      limpiarDatosSesion()

      const { pathname, search } = ubicacionRef.current

      if (pathname !== '/login' && pathname !== '/registro') {
        navigate('/login', {
          replace: true,
          state: {
            sesionExpirada: true,
            desde: `${pathname}${search}`
          }
        })
      }
    })

    return () => configurarManejadorSesionExpirada(null)
  }, [limpiarDatosSesion, navigate])

  useEffect(() => {
    const token = localStorage.getItem('token')

    if (!token) return undefined
    if (sesionSolicitada.current) return undefined

    sesionSolicitada.current = true

    consultarSesion()
      .then(({ data }) => {
        setUsuario(data.usuario)
        localStorage.setItem('usuario', JSON.stringify(data.usuario))
      })
      .catch((error) => {
        if (esSesionExpirada(error) && !sesionExpiradaRef.current) {
          limpiarDatosSesion()
        }
      })
      .finally(() => setCargando(false))
  }, [limpiarDatosSesion])

  const registrar = useCallback(async (datos) => {
    const { data } = await registrarUsuario(datos)

    sesionExpiradaRef.current = false
    localStorage.setItem('token', data.token)
    localStorage.setItem('usuario', JSON.stringify(data.usuario))
    setUsuario(data.usuario)

    return data
  }, [])

  const iniciarSesion = useCallback(async (datos) => {
    const { data } = await iniciarSesionUsuario(datos)

    sesionExpiradaRef.current = false
    localStorage.setItem('token', data.token)
    localStorage.setItem('usuario', JSON.stringify(data.usuario))
    setUsuario(data.usuario)

    return data
  }, [])

  const actualizarPerfil = useCallback(async (datos) => {
    const { data } = await actualizarMiPerfil(datos)
    localStorage.setItem('usuario', JSON.stringify(data.usuario))
    setUsuario(data.usuario)
    return data
  }, [])

  const cerrarSesion = useCallback(() => {
    sesionExpiradaRef.current = false
    limpiarDatosSesion()
  }, [limpiarDatosSesion])

  return (
    <AuthContext.Provider value={{
      usuario,
      cargando,
      autenticado: Boolean(usuario),
      registrar,
      iniciarSesion,
      actualizarPerfil,
      cerrarSesion
    }}>
      {children}
    </AuthContext.Provider>
  )
}
