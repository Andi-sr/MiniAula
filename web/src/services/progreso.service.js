import api from './api'

export function obtenerProgresoLecciones(cursoId) {
  return api.get(`/cursos/${cursoId}/progreso/lecciones`)
}

export function completarLeccion(cursoId, leccionId) {
  return api.post(`/cursos/${cursoId}/lecciones/${leccionId}/completar`)
}
