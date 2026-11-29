import api from './api'

export function listarCursos({ q, categoria, page, limit } = {}) {
  const params = {}

  if (q) params.q = q
  if (categoria) params.categoria = categoria
  if (page !== undefined) params.page = page
  if (limit !== undefined) params.limit = limit

  return api.get('/cursos', { params })
}

export function obtenerCurso(cursoId) {
  return api.get(`/cursos/${cursoId}`)
}

export function obtenerLeccionCurso(cursoId, leccionId) {
  return api.get(`/cursos/${cursoId}/lecciones/${leccionId}`)
}
