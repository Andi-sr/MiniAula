
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ClipboardList, CheckCircle2, RotateCcw } from 'lucide-react'

import { obtenerCursoInscrito } from '../../services/inscripcion.service'
import { interpretarError } from '../../services/errores'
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

import './Cuestionario.css'

function Cuestionario() {
  const { id, leccionId } = useParams()

  const [info, setInfo] = useState(null)
  const [cuestionario, setCuestionario] = useState(null)
  const [resultado, setResultado] = useState(null)
  const [respuestas, setRespuestas] = useState({})

  const [vista, setVista] = useState('resumen')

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
        setCuestionario(null)
        setResultado(null)
        setRespuestas({})
        setVista('resumen')

        const [respuestaInscripcion, datosCuestionario] =
          await Promise.all([
            obtenerCursoInscrito(id),
            obtenerCuestionario(leccionId)
          ])

        const temario = respuestaInscripcion.data.temario || []

        const leccion = temario.find(
          (item) => Number(item.id) === Number(leccionId)
        ) || null

        if (!leccion) {
          throw new Error(
            'No encontramos el cuestionario en el temario del curso.'
          )
        }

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
  }, [id, leccionId])

  // Comenzar un intento nuevo.
  const comenzarCuestionario = () => {
    if (!cuestionario || intentosAgotados) return

    setRespuestas({})
    setResultado(null)
    setErrorInfo(null)
    setVista('preguntas')
  }

  // Enviar las respuestas al backend.
  const enviar = async () => {
    if (
      !cuestionario ||
      resultado ||
      enviandoRef.current ||
      vista !== 'preguntas'
    ) {
      return
    }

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

      // Actualizar el progreso del curso.
      try {
        const respuestaInscripcion = await obtenerCursoInscrito(id)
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
          adaptado.siguienteTipo = siguiente?.tipo || null
        }
      } catch {
        fallosActualizacion.push(
          'No se pudo actualizar el progreso del temario.'
        )
      }

      // Actualizar los intentos y la mejor nota.
      try {
        const actualizacion = await obtenerCuestionario(leccionId)

        const cuestionarioActualizado = adaptarCuestionario({
          ...actualizacion,
          leccion: info?.leccion,
          cursoTitulo: info?.curso?.titulo
        })

        if (cuestionarioActualizado) {
          setCuestionario(cuestionarioActualizado)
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
        setVista('resultado')
      }
    } catch (err) {
      setErrorInfo(interpretarError(err, 'accion'))
    } finally {
      enviandoRef.current = false
      setEnviando(false)
    }
  }

  // Volver al resumen después de consultar un resultado.
  const volverAlResumen = () => {
    setResultado(null)
    setRespuestas({})
    setErrorInfo(null)
    setVista('resumen')
  }

  const temarioHref = `/mis-cursos/${id}`

  const maxIntentos = cuestionario?.maxIntentos ?? MAX_INTENTOS

  const intentosRealizados = cuestionario?.intentosRealizados ?? 0

  const intentosRestantes = cuestionario?.intentosRestantes ?? maxIntentos

  const intentosAgotados = intentosRestantes <= 0

  const preguntas = cuestionario?.preguntas || []

  const respondidas = preguntas.filter(
    (pregunta) => respuestas[pregunta.id] !== undefined
  ).length

  const notaMinima = cuestionario?.notaMinima

  const leccionSiguiente = info?.temario?.find(
    (item) => Number(item.id) === Number(resultado?.siguienteLeccionId)
  )

  const tipoLeccionSiguiente =
    resultado?.siguienteTipo || leccionSiguiente?.tipo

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
            {vista === 'resumen'
              ? 'Consulta tu progreso antes de comenzar.'
              : vista === 'resultado'
                ? 'Resultado del cuestionario'
                : 'Responde todas las preguntas y envía tus respuestas.'}
          </p>
        </div>
      </header>

      {cargando ? (
        <div className="cuestionario-estado">
          Preparando el cuestionario...
        </div>
      ) : (
        <>
          <ErrorMessage {...errorInfo} />

          {/* RESUMEN DEL CUESTIONARIO */}
          {vista === 'resumen' && cuestionario && (
            <div className="cuestionario-resumen">

              <div className="cuestionario-resumen-titulo">
                <ClipboardList size={28} />

                <div>
                  <h2>Resumen de tu cuestionario</h2>
                  <p>Revisa tus resultados y tus intentos disponibles.</p>
                </div>
              </div>

              <div className="cuestionario-datos">

                <div>
                  <span>Intentos realizados</span>
                  <strong>
                    {intentosRealizados} de {maxIntentos}
                  </strong>
                </div>

                <div>
                  <span>Intentos restantes</span>
                  <strong>{intentosRestantes}</strong>
                </div>

                <div>
                  <span>Mejor nota obtenida</span>
                  <strong>
                    {cuestionario.mejorNota !== null
                      ? `${cuestionario.mejorNota} / 100`
                      : 'Sin intentos'}
                  </strong>
                </div>

                <div>
                  <span>Nota mínima de aprobación</span>
                  <strong>
                    {notaMinima !== null && notaMinima !== undefined
                      ? `${notaMinima} / 100`
                      : 'No disponible'}
                  </strong>
                </div>

              </div>

              <div className="cuestionario-resumen-estado">
                {cuestionario.aprobado ? (
                  <>
                    <CheckCircle2 size={24} />

                    <div>
                      <strong>¡Ya aprobaste este cuestionario!</strong>
                      <p>
                        Puedes realizar otro intento para mejorar tu nota
                        mientras tengas intentos disponibles.
                      </p>
                    </div>
                  </>
                ) : intentosRealizados > 0 ? (
                  <>
                    <RotateCcw size={24} />

                    <div>
                      <strong>Puedes volver a intentarlo</strong>
                      <p>
                        Continúa practicando para alcanzar la nota mínima
                        de aprobación.
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <ClipboardList size={24} />

                    <div>
                      <strong>¡Es hora de demostrar lo aprendido!</strong>
                      <p>
                        Todavía no has realizado este cuestionario.
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="cuestionario-resumen-acciones">

                {!intentosAgotados ? (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={comenzarCuestionario}
                  >
                    {intentosRealizados === 0
                      ? 'Comenzar cuestionario'
                      : 'Intentar de nuevo'}
                  </button>
                ) : (
                  <p className="cuestionario-intentos-finalizados">
                    Has utilizado tus 3 intentos disponibles.
                    Tu mejor nota se conserva.
                  </p>
                )}

                <Link
                  to={temarioHref}
                  className="secondary-button"
                >
                  Volver al temario
                </Link>

              </div>

            </div>
          )}

          {/* PREGUNTAS DEL CUESTIONARIO */}
          {vista === 'preguntas' && cuestionario && (
            <>
              <div className="cuestionario-datos">

                <div>
                  <span>Intento actual</span>
                  <strong>
                    {intentosRealizados + 1} de {maxIntentos}
                  </strong>
                </div>

                <div>
                  <span>Intentos restantes después de este</span>
                  <strong>
                    {Math.max(0, intentosRestantes - 1)}
                  </strong>
                </div>

                <div>
                  <span>Nota mínima de aprobación</span>
                  <strong>
                    {notaMinima !== null && notaMinima !== undefined
                      ? `${notaMinima} / 100`
                      : 'No disponible'}
                  </strong>
                </div>

                <div>
                  <span>Preguntas respondidas</span>
                  <strong>
                    {respondidas} de {preguntas.length}
                  </strong>
                </div>

              </div>

              <div className="cuestionario-preguntas">
                {preguntas.map((pregunta, indice) => (
                  <PreguntaCuestionario
                    key={pregunta.id}
                    pregunta={pregunta}
                    numero={indice + 1}
                    respuesta={respuestas[pregunta.id]}
                    deshabilitado={enviando}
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
                  disabled={
                    enviando ||
                    preguntas.length === 0
                  }
                  onClick={enviar}
                >
                  {enviando ? 'Enviando...' : 'Enviar respuestas'}
                </button>

                <button
                  type="button"
                  className="secondary-button"
                  disabled={enviando}
                  onClick={volverAlResumen}
                >
                  Volver al resumen
                </button>

              </div>
            </>
          )}

          {/* RESULTADO DEL INTENTO */}
          {vista === 'resultado' && resultado && (
            <ResultadoCuestionario
              resultado={resultado}
              siguienteHref={siguienteHref}
              temarioHref={temarioHref}
              onReiniciar={
                intentosRestantes > 0
                  ? volverAlResumen
                  : null
              }
            />
          )}

          {!cuestionario && !errorInfo && (
            <div className="cuestionario-estado">
              No se pudo cargar la información del cuestionario.
            </div>
          )}

        </>
      )}

    </section>
  )
}

export default Cuestionario
