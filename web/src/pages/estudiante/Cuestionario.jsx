import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ClipboardList } from 'lucide-react'

import api from '../../services/api'
import { esSesionExpirada, interpretarError } from '../../services/errores'
import {
  MAX_INTENTOS,
  adaptarCuestionario,
  adaptarResultado,
  enviarRespuestas,
  obtenerCuestionario
} from '../../services/cuestionario.service'
import ErrorMessage from '../../components/ErrorMessage'
import PreguntaCuestionario from '../../components/PreguntaCuestionario'
import ResultadoCuestionario from '../../components/ResultadoCuestionario'
import { useAuth } from '../../context/AuthContext'
import './Cuestionario.css'

function Cuestionario() {
  const { id, leccionId } = useParams()
  const { cerrarSesion } = useAuth()

  const [info, setInfo] = useState(null)
  const [cuestionario, setCuestionario] = useState(null)
  const [resultado, setResultado] = useState(null)
  const [respuestas, setRespuestas] = useState({})
  const [cargando, setCargando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [errorInfo, setErrorInfo] = useState(null)
  const enviandoRef = useRef(false)

  useEffect(() => {
    let activo = true

    const prepararCuestionario = async () => {
      try {
        setCargando(true)
        setErrorInfo(null)

        const [respuestaInscripcion, respuestaLeccion, datosCuestionario] =
          await Promise.all([
            api.get(`/inscripciones/cursos/${id}`),
            api.get(`/cursos/${id}/lecciones/${leccionId}`),
            obtenerCuestionario(leccionId)
          ])

        const temario = respuestaInscripcion.data.temario || []
        const leccion = respuestaLeccion.data.leccion || null

        if (!activo) return

        setInfo({
          curso: respuestaInscripcion.data.curso,
          leccion,
          temario
        })
        setCuestionario(adaptarCuestionario({
          ...datosCuestionario,
          leccion,
          cursoTitulo: respuestaInscripcion.data.curso?.titulo
        }))
      } catch (err) {
        if (esSesionExpirada(err)) {
          cerrarSesion()
          return
        }

        if (activo) {
          setErrorInfo(interpretarError(err, 'carga'))
        }
      } finally {
        if (activo) {
          setCargando(false)
        }
      }
    }

    prepararCuestionario()

    return () => {
      activo = false
    }
  }, [cerrarSesion, id, leccionId])

  const enviar = async () => {
    if (!cuestionario || resultado || enviandoRef.current) return

    const sinResponder = cuestionario.preguntas.filter(
      (pregunta) => respuestas[pregunta.id] === undefined
    )

    if (sinResponder.length > 0) {
      setErrorInfo({
        titulo: 'Respuestas incompletas',
        mensaje: `Responde las ${sinResponder.length} preguntas pendientes antes de enviar.`
      })
      return
    }

    if (intentosAgotados) {
      setErrorInfo({
        titulo: 'Intentos agotados',
        mensaje: 'Ya alcanzaste el número máximo de intentos.'
      })
      return
    }

    enviandoRef.current = true

    try {
      setEnviando(true)
      setErrorInfo(null)

      const datos = await enviarRespuestas({
        cursoId: Number(id),
        leccionId: Number(leccionId),
        respuestas
      })

      const adaptado = adaptarResultado(datos)
      const fallosActualizacion = []

      try {
        const respuestaInscripcion = await api.get(
          `/inscripciones/cursos/${id}`
        )
        const temario = respuestaInscripcion.data.temario || []

        setInfo((actual) => actual ? {
          ...actual,
          curso: respuestaInscripcion.data.curso || actual.curso,
          temario
        } : actual)

        if (adaptado?.aprobado && temario.length > 0) {
          const indice = temario.findIndex(
            (item) => Number(item.id) === Number(leccionId)
          )
          const siguiente = temario[indice + 1]

          adaptado.siguienteLeccionId = siguiente?.id ?? null

          if (siguiente) {
            try {
              const respuestaSiguiente = await api.get(
                `/cursos/${id}/lecciones/${siguiente.id}`
              )
              adaptado.siguienteTipo =
                respuestaSiguiente.data.leccion?.tipo || siguiente.tipo || null
            } catch {
              adaptado.siguienteTipo = siguiente.tipo || null
              fallosActualizacion.push(
                'No se pudo consultar el tipo de la siguiente lección.'
              )
            }
          }
        }
      } catch {
        fallosActualizacion.push(
          'No se pudo actualizar el progreso del temario.'
        )
      }

      try {
        const actualizacion = await obtenerCuestionario(leccionId)

        if (adaptado && actualizacion.resultados) {
          setCuestionario((actual) => actual
            ? {
              ...actual,
              intentoActual: Math.min(
                actualizacion.resultados.intentosRealizados + 1,
                MAX_INTENTOS
              ),
              intentosRestantes: actualizacion.resultados.intentosRestantes,
              mejorNota: actualizacion.resultados.mejorNota,
              aprobado: actualizacion.resultados.aprobado
            }
            : actual)
        }
      } catch {
        fallosActualizacion.push(
          'No se pudo actualizar el estado de los intentos.'
        )
      }

      if (fallosActualizacion.length > 0) {
        setErrorInfo({
          titulo: 'Resultado guardado',
          mensaje: `${fallosActualizacion.join(' ')} Puedes volver a consultar el temario para ver el progreso actualizado.`
        })
      }

      if (adaptado) {
        setResultado(adaptado)
      }
    } catch (err) {
      setErrorInfo(interpretarError(err, 'accion'))
    } finally {
      enviandoRef.current = false
      setEnviando(false)
    }
  }

  const reiniciar = () => {
    setResultado(null)
    setRespuestas({})
    setErrorInfo(null)
  }

  const temarioHref = `/mis-cursos/${id}`
  const maxIntentos = cuestionario?.maxIntentos ?? MAX_INTENTOS
  const intentoActual = cuestionario?.intentoActual ?? null
  const intentosRestantes = cuestionario?.intentosRestantes ?? null
  const intentosAgotados = cuestionario
    ? intentosRestantes !== null
      ? intentosRestantes <= 0
      : intentoActual !== null && intentoActual > maxIntentos
    : false
  const preguntas = cuestionario?.preguntas || []
  const respondidas = preguntas.filter(
    (pregunta) => respuestas[pregunta.id] !== undefined
  ).length
  const leccionSiguiente = info?.temario?.find(
    (item) => Number(item.id) === Number(resultado?.siguienteLeccionId)
  )
  const tipoLeccionSiguiente = resultado?.siguienteTipo || leccionSiguiente?.tipo
  const siguienteHref = resultado?.siguienteLeccionId
    ? `/mis-cursos/${id}/lecciones/${resultado.siguienteLeccionId}${tipoLeccionSiguiente === 'cuestionario' ? '/cuestionario' : ''}`
    : null

  return (
    <section className="cuestionario-page">
      <Link
        to={temarioHref}
        className="cuestionario-volver"
        aria-label="Volver al temario"
      >
        <ArrowLeft size={18} />
        Volver al temario
      </Link>

      <header className="cuestionario-encabezado">
        <div className="cuestionario-encabezado-icono">
          <ClipboardList size={34} />
        </div>

        <div>
          <span>{info?.curso?.titulo || 'Curso'}</span>
          <h1>{info?.leccion?.titulo || 'Cuestionario'}</h1>
          <p>
            {resultado
              ? 'Resultado del cuestionario'
              : 'Responde todas las preguntas y envía tus respuestas.'}
          </p>
        </div>
      </header>

      <div className="cuestionario-datos">
        <div>
          <span>Intento actual</span>
          <strong>{intentoActual ?? '—'} de {maxIntentos}</strong>
        </div>

        <div>
          <span>Intentos restantes</span>
          <strong>{intentosRestantes ?? '—'}</strong>
        </div>

        <div>
          <span>Nota mínima de aprobación</span>
          <strong>
            {cuestionario?.notaMinima === null || !cuestionario
              ? 'Pendiente de configuración'
              : `${cuestionario.notaMinima} / 100`}
          </strong>
        </div>

        {cuestionario && (
          <div>
            <span>Preguntas respondidas</span>
            <strong>{respondidas} de {preguntas.length}</strong>
          </div>
        )}
      </div>

      {cargando ? (
        <div className="cuestionario-estado">
          Preparando el cuestionario...
        </div>
      ) : (
        <>
          <ErrorMessage {...errorInfo} />

          {resultado ? (
            <ResultadoCuestionario
              resultado={resultado}
              siguienteHref={siguienteHref}
              temarioHref={temarioHref}
              onReiniciar={
                resultado.aprobado !== true && intentosRestantes > 0
                  ? reiniciar
                  : null
              }
            />
          ) : (
            <>
              <div className="cuestionario-preguntas">
                {preguntas.map((pregunta, indice) => (
                  <PreguntaCuestionario
                    key={pregunta.id}
                    pregunta={pregunta}
                    numero={indice + 1}
                    respuesta={respuestas[pregunta.id]}
                    deshabilitado={enviando || intentosAgotados}
                    onSeleccionar={(preguntaId, opcionId) => {
                      setRespuestas((actuales) => ({
                        ...actuales,
                        [preguntaId]: opcionId
                      }))
                    }}
                  />
                ))}
              </div>

              {preguntas.length === 0 && !errorInfo && (
                <div className="cuestionario-estado">
                  Este cuestionario todavía no tiene preguntas.
                </div>
              )}

              <div className="cuestionario-enviar">
                <button
                  type="button"
                  className="primary-button"
                  disabled={enviando || intentosAgotados || preguntas.length === 0}
                  onClick={enviar}
                >
                  {enviando ? 'Enviando...' : 'Enviar respuestas'}
                </button>

                {intentosAgotados && (
                  <p>No tienes intentos disponibles.</p>
                )}
              </div>
            </>
          )}
        </>
      )}
    </section>
  )
}

export default Cuestionario
