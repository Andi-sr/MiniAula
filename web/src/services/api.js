import axios from 'axios'

let manejadorSesionExpirada = null

function esRutaPublica(url = '') {
  const ruta = String(url).split('?')[0]
  return ruta === '/auth/login' || ruta === '/auth/register'
}

export function configurarManejadorSesionExpirada(manejador) {
  manejadorSesionExpirada = typeof manejador === 'function' ? manejador : null
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (typeof config.headers?.delete === 'function') {
      config.headers.delete('Content-Type')
    } else {
      delete config.headers['Content-Type']
    }
  }

  return config
})

api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    const config = error.config || {}
    const publica = config.skipSessionExpirada === true || esRutaPublica(config.url)
    const autenticada = Boolean(localStorage.getItem('token'))
    const sesionExpirada = error?.response?.status === 401

    if (sesionExpirada && autenticada && !publica && manejadorSesionExpirada) {
      manejadorSesionExpirada(error)
    }

    return Promise.reject(error)
  }
)

export default api
