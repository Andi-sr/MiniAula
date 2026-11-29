import api from './api'

export const MAX_INTENTOS = 3

function numeroSeguro(valor, porDefecto = null) {
  if (valor === null || valor === undefined || valor === '') return porDefecto

  const numero = Number(valor)

  return Number.isFinite(numero) ? numero : porDefecto
}

function textoSeguro(valor, porDefecto = '') {
  if (typeof valor !== 'string') return porDefecto
  return valor.slice(0, 1000)
}

function enteroPositivo(valor) {
  const numero = numeroSeguro(valor, 0)
  return Number.isInteger(numero) && numero > 0 ? numero : null
}

export async function obtenerCuestionario(leccionId) {
  const idLeccion = enteroPositivo(leccionId)

  if (!idLeccion) {
    throw new Error('Identificador de cuestionario no válido.')
  }

  const [respuestaPreguntas, respuestaResultados] = await Promise.all([
    api.get(`/intentos/lecciones/${idLeccion}/preguntas`),
    api.get(`/intentos/lecciones/${idLeccion}/intentos`)
  ])

  return {
    preguntas: respuestaPreguntas.data.preguntas || [],
    resultados: respuestaResultados.data.resultados || null
  }
}

export async function consultarResultados(leccionId) {
  const idLeccion = enteroPositivo(leccionId)

  if (!idLeccion) {
    throw new Error('Identificador de cuestionario no válido.')
  }

  const { data } = await api.get(`/intentos/lecciones/${idLeccion}/intentos`)
  return data.resultados || null
}

export async function enviarRespuestas({ cursoId, leccionId, respuestas }) {
  const idCurso = enteroPositivo(cursoId)
  const idLeccion = enteroPositivo(leccionId)

  if (!idCurso || !idLeccion) {
    throw new Error('No pudimos identificar el curso o el cuestionario.')
  }

  const respuestasBackend = Object.entries(respuestas || {})
    .map(([preguntaId, opcionId]) => ({
      preguntaId: enteroPositivo(preguntaId),
      respuesta: numeroSeguro(opcionId, -1) - 1
    }))
    .filter((respuesta) => (
      respuesta.preguntaId !== null &&
      Number.isInteger(respuesta.respuesta) &&
      respuesta.respuesta >= 0
    ))

  const { data } = await api.post(
    `/intentos/lecciones/${idLeccion}/intentos`,
    {
      cursoId: idCurso,
      respuestas: respuestasBackend
    }
  )

  return data
}

export function adaptarCuestionario(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    return null
  }

  const resultados = datos.resultados || {}
  const preguntas = Array.isArray(datos.preguntas)
    ? datos.preguntas.map((pregunta, indicePregunta) => ({
      id: pregunta.id ?? indicePregunta + 1,
      enunciado: textoSeguro(
        pregunta.enunciado ?? pregunta.pregunta,
        'Enunciado no disponible'
      ),
      opciones: (Array.isArray(pregunta.opciones)
        ? pregunta.opciones
        : []
      ).map((opcion, indiceOpcion) => ({
        id: indiceOpcion + 1,
        texto: textoSeguro(
          typeof opcion === 'string'
            ? opcion
            : opcion.texto ?? opcion.text,
          `Opción ${indiceOpcion + 1}`
        )
      }))
    }))
    : []

  const intentosRealizados = numeroSeguro(
    resultados.intentosRealizados,
    0
  )
  const intentoActual = Math.min(intentosRealizados + 1, MAX_INTENTOS)

  return {
    id: datos.leccion?.id ?? null,
    titulo: textoSeguro(datos.leccion?.titulo, 'Cuestionario'),
    cursoTitulo: textoSeguro(datos.cursoTitulo),
    intentoActual,
    maxIntentos: MAX_INTENTOS,
    notaMinima: numeroSeguro(datos.leccion?.notaMinima),
    intentosRestantes: numeroSeguro(
      resultados.intentosRestantes,
      MAX_INTENTOS - intentosRealizados
    ),
    mejorNota: numeroSeguro(resultados.mejorNota),
    aprobado: resultados.aprobado === true,
    preguntas
  }
}

export function adaptarResultado(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    return null
  }

  const aprobado = typeof datos.intento?.aprobado === 'boolean'
    ? datos.intento.aprobado
    : null

  return {
    nota: numeroSeguro(datos.intento?.nota ?? datos.nota),
    aprobado,
    mejorNota: numeroSeguro(datos.mejorNota),
    intentosUtilizados: numeroSeguro(
      datos.intentosRealizados ?? datos.intento?.numero
    ),
    intentosRestantes: numeroSeguro(datos.intentosRestantes),
    mensaje: textoSeguro(datos.mensaje, 'Resultado recibido del servidor.'),
    puedeSiguiente: aprobado === true,
    siguienteLeccionId: null
  }
}
