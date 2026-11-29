import api from './api'

export function listarMisCursos() {
  return api.get('/inscripciones/mis-cursos')
}

export function obtenerEstadoInscripcion(cursoId) {
  return api.get(`/inscripciones/cursos/${cursoId}/estado`)
}

export function obtenerCursoInscrito(cursoId) {
  return api.get(`/inscripciones/cursos/${cursoId}`)
}

export function inscribirseEnCurso(cursoId) {
  return api.post(`/cursos/${cursoId}/inscripcion`)
}
