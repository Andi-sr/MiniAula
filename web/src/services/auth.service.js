import api from './api'

export function consultarSesion(config = {}) {
  return api.get('/auth/sesion', config)
}

export function registrarUsuario(datos) {
  return api.post('/auth/register', datos, { skipSessionExpirada: true })
}

export function iniciarSesionUsuario(datos) {
  return api.post('/auth/login', datos, { skipSessionExpirada: true })
}
