import api from './api'

function numeroSeguro(valor) {
  if (valor === null || valor === undefined || valor === '') return null

  const numero = Number(valor)

  return Number.isFinite(numero) ? numero : null
}

function adaptarLeccionMasDetencion(datos) {
  const bruta = datos.leccionMasDetencion

  if (!bruta || typeof bruta !== 'object' || Array.isArray(bruta)) {
    return null
  }

  const leccionId = numeroSeguro(bruta.leccionId ?? bruta.id)
  const detenidos = numeroSeguro(bruta.detenidos) ?? 0

  if (leccionId === null || detenidos <= 0) return null

  return {
    leccionId,
    orden: numeroSeguro(bruta.orden),
    titulo: String(bruta.titulo || 'Lección sin título'),
    detenidos
  }
}

export function adaptarEstadisticasInstructor(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    return null
  }

  const lecciones = Array.isArray(datos.lecciones)
    ? datos.lecciones
      .map((leccion) => ({
        leccionId: numeroSeguro(leccion.leccionId ?? leccion.id),
        orden: numeroSeguro(leccion.orden),
        titulo: String(leccion.titulo || 'Lección sin título'),
        tipo: String(leccion.tipo || ''),
        llegaron: numeroSeguro(leccion.llegaron) ?? 0,
        completaron: numeroSeguro(leccion.completaron) ?? 0,
        detenidos: numeroSeguro(leccion.detenidos) ?? 0
      }))
      .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
    : []

  const resultadosBrutos = datos.resultados || {}

  return {
    cursoId: numeroSeguro(datos.cursoId),
    inscritos: numeroSeguro(datos.inscritos) ?? 0,
    progresoPromedio: numeroSeguro(datos.progresoPromedio),
    notaPromedio: numeroSeguro(datos.notaPromedio),
    completaronCurso: numeroSeguro(datos.completaronCurso) ?? 0,
    lecciones,
    leccionMasDetencion: adaptarLeccionMasDetencion(datos),
    resultados: {
      disponible: Boolean(resultadosBrutos.disponible),
      evaluados: numeroSeguro(resultadosBrutos.evaluados) ?? 0,
      notaPromedio: numeroSeguro(resultadosBrutos.notaPromedio),
      aprobados: numeroSeguro(resultadosBrutos.aprobados) ?? 0,
      agotaronIntentos: numeroSeguro(resultadosBrutos.agotaronIntentos) ?? 0
    }
  }
}

export async function obtenerEstadisticasInstructor(cursoId, { signal } = {}) {
  const { data } = await api.get(
    `/instructor/cursos/${cursoId}/estadisticas`,
    { signal }
  )

  return adaptarEstadisticasInstructor(data)
}
