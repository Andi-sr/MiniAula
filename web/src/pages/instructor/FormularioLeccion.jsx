
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BookOpen,
  BookMarked,
  ClipboardList,
  Video,
  Eye,
  ArrowRight,
  Plus,
  Trash2,
  CircleCheck
} from 'lucide-react'

import ErrorMessage from '../../components/ErrorMessage'
import VideoPreview from '../../components/VideoPreview'
import './Instructor.css'
import './FormularioLeccion.css'

const EXTENSIONES_VIDEO = ['mp4', 'webm', 'mov']
const LIMITE_VIDEO_BYTES = 100 * 1024 * 1024

const nuevaPregunta = () => ({
  enunciado: '',
  opciones: ['', ''],
  correcta: 0
})

function FormularioLeccion({
  cursoId,
  leccion,
  onSubmit,
  guardando,
  errorInfo,
  onLimpiarError,
  textoBoton
}) {
  const navigate = useNavigate()
  const enviandoRef = useRef(false)
  const inputVideoRef = useRef(null)

  const [formulario, setFormulario] = useState({
    titulo: leccion?.titulo || '',
    contenido: leccion?.contenido || '',
    tipo: leccion?.tipo || 'contenido',
    notaMinima: leccion?.notaMinima ?? ''
  })

  const [preguntas, setPreguntas] = useState([nuevaPregunta()])
  const [archivoVideo, setArchivoVideo] = useState(null)
  const [quitarVideo, setQuitarVideo] = useState(false)
  const [errores, setErrores] = useState({})
  const [viendoVideo, setViendoVideo] = useState(false)

  const esCuestionario = formulario.tipo === 'cuestionario'

  const actualizarCampo = (campo, valor) => {
    setFormulario({ ...formulario, [campo]: valor })
    setErrores({ ...errores, [campo]: '' })
    onLimpiarError?.()
  }

  const actualizarPregunta = (indice, campo, valor) => {
    setPreguntas(actuales =>
      actuales.map((pregunta, i) =>
        i === indice ? { ...pregunta, [campo]: valor } : pregunta
      )
    )

    setErrores(actuales => ({
      ...actuales,
      preguntas: ''
    }))
  }

  const actualizarOpcion = (indicePregunta, indiceOpcion, valor) => {
    setPreguntas(actuales =>
      actuales.map((pregunta, i) => {
        if (i !== indicePregunta) return pregunta

        const opciones = [...pregunta.opciones]
        opciones[indiceOpcion] = valor

        return { ...pregunta, opciones }
      })
    )
  }

  const agregarPregunta = () => {
    setPreguntas(actuales => [...actuales, nuevaPregunta()])
  }

  const eliminarPregunta = indice => {
    setPreguntas(actuales =>
      actuales.filter((_, i) => i !== indice)
    )
  }

  // Agregar opciones hasta un máximo de 6.
  const agregarOpcion = indicePregunta => {
    setPreguntas(actuales =>
      actuales.map((pregunta, i) => {
        if (i !== indicePregunta || pregunta.opciones.length >= 6) {
          return pregunta
        }

        return {
          ...pregunta,
          opciones: [...pregunta.opciones, '']
        }
      })
    )
  }

  // Eliminar opciones, conservando un mínimo de 2.
  const eliminarOpcion = (indicePregunta, indiceOpcion) => {
    setPreguntas(actuales =>
      actuales.map((pregunta, i) => {
        if (i !== indicePregunta || pregunta.opciones.length <= 2) {
          return pregunta
        }

        const opciones = pregunta.opciones.filter(
          (_, j) => j !== indiceOpcion
        )

        let correcta = pregunta.correcta

        if (correcta === indiceOpcion) {
          correcta = 0
        } else if (correcta > indiceOpcion) {
          correcta--
        }

        return {
          ...pregunta,
          opciones,
          correcta
        }
      })
    )
  }

  const seleccionarVideo = evento => {
    const archivo = evento.target.files?.[0] || null
    setArchivoVideo(archivo)
    setQuitarVideo(false)
    setErrores({ ...errores, video: '' })
    onLimpiarError?.()
  }

  const quitarArchivo = () => {
    setArchivoVideo(null)
    setErrores({ ...errores, video: '' })
    onLimpiarError?.()

    if (inputVideoRef.current) {
      inputVideoRef.current.value = ''
    }
  }

  const validarVideo = () => {
    if (!archivoVideo || esCuestionario) return ''

    if (archivoVideo.size === 0) {
      return 'El archivo seleccionado está vacío.'
    }

    const extension = archivoVideo.name.split('.').pop()?.toLowerCase()

    if (!EXTENSIONES_VIDEO.includes(extension)) {
      return 'Solo se permiten videos MP4, WebM o MOV.'
    }

    if (archivoVideo.size > LIMITE_VIDEO_BYTES) {
      return 'El video supera el límite de 100 MB.'
    }

    return ''
  }

  const validar = () => {
    const nuevosErrores = {}
    const titulo = formulario.titulo.trim()
    const contenido = formulario.contenido.trim()

    if (titulo.length < 3 || titulo.length > 150) {
      nuevosErrores.titulo =
        'El título debe tener entre 3 y 150 caracteres.'
    }

    if (!contenido) {
      nuevosErrores.contenido = esCuestionario
        ? 'Agrega las instrucciones del cuestionario.'
        : 'El contenido es obligatorio.'
    }

    if (esCuestionario) {
      const nota = Number(formulario.notaMinima)

      if (
        formulario.notaMinima === '' ||
        !Number.isInteger(nota) ||
        nota < 0 ||
        nota > 100
      ) {
        nuevosErrores.notaMinima =
          'La nota mínima debe estar entre 0 y 100.'
      }

      if (preguntas.length === 0) {
        nuevosErrores.preguntas =
          'Agrega al menos una pregunta.'
      }

      preguntas.forEach((pregunta, indice) => {
        if (pregunta.enunciado.trim().length < 5) {
          nuevosErrores.preguntas =
            `La pregunta ${indice + 1} debe tener al menos 5 caracteres.`
        } else if (
          pregunta.opciones.length < 2 ||
          pregunta.opciones.length > 6 ||
          pregunta.opciones.some(opcion => !opcion.trim())
        ) {
          nuevosErrores.preguntas =
            `La pregunta ${indice + 1} debe tener entre 2 y 6 opciones completas.`
        }
      })
    }

    const errorVideo = validarVideo()

    if (errorVideo) {
      nuevosErrores.video = errorVideo
    }

    setErrores(nuevosErrores)
    return Object.keys(nuevosErrores).length === 0
  }

  const manejarEnvio = async evento => {
    evento.preventDefault()

    if (enviandoRef.current || guardando || !validar()) return

    enviandoRef.current = true

    const datos = {
      titulo: formulario.titulo.trim(),
      contenido: formulario.contenido.trim()
    }

    if (!leccion) {
      datos.tipo = formulario.tipo
    }

    if (esCuestionario) {
      datos.notaMinima = Number(formulario.notaMinima)

      datos.preguntas = preguntas.map(pregunta => ({
        enunciado: pregunta.enunciado.trim(),
        opciones: pregunta.opciones.map(opcion => opcion.trim()),
        correcta: Number(pregunta.correcta)
      }))
    } else if (!leccion) {
      datos.notaMinima = null
    }

    try {
      await onSubmit(datos, {
        archivoVideo: esCuestionario ? null : archivoVideo,
        quitarVideo: esCuestionario ? false : quitarVideo
      })
    } finally {
      enviandoRef.current = false
    }
  }

  return (
    <form className="auth-form w-100" onSubmit={manejarEnvio}>
      <ErrorMessage {...errorInfo} />

      <label className="form-label">Tipo de lección</label>

      <div className="instructor-checkbox">
        <label className="form-label" htmlFor="tipo-contenido">
          <input
            id="tipo-contenido"
            type="radio"
            name="tipo-leccion"
            checked={!esCuestionario}
            disabled={Boolean(leccion) || guardando}
            onChange={() => actualizarCampo('tipo', 'contenido')}
          />
          Contenido
        </label>

        <label className="form-label" htmlFor="tipo-cuestionario">
          <input
            id="tipo-cuestionario"
            type="radio"
            name="tipo-leccion"
            checked={esCuestionario}
            disabled={Boolean(leccion) || guardando}
            onChange={() => actualizarCampo('tipo', 'cuestionario')}
          />
          Cuestionario
        </label>
      </div>

      {leccion && (
        <span className="instructor-ayuda">
          El tipo de una lección existente no se puede cambiar.
        </span>
      )}

      <label className="form-label" htmlFor="leccion-titulo">
        Título
      </label>

      <div className="auth-input">
        <BookOpen size={19} />
        <input
          id="leccion-titulo"
          className="form-control"
          name="titulo"
          type="text"
          minLength={3}
          maxLength={150}
          required
          placeholder="Título de la lección"
          value={formulario.titulo}
          onChange={evento =>
            actualizarCampo('titulo', evento.target.value)
          }
        />
      </div>

      {errores.titulo && (
        <p className="auth-error">{errores.titulo}</p>
      )}

      <label className="form-label" htmlFor="leccion-contenido">
        {esCuestionario ? 'Instrucciones' : 'Contenido'}
      </label>

      <textarea
        id="leccion-contenido"
        name="contenido"
        className="auth-textarea form-control"
        required
        placeholder={
          esCuestionario
            ? 'Indicaciones para responder el cuestionario'
            : 'Escribe aquí el contenido de la lección'
        }
        value={formulario.contenido}
        onChange={evento =>
          actualizarCampo('contenido', evento.target.value)
        }
      />

      {errores.contenido && (
        <p className="auth-error">{errores.contenido}</p>
      )}

      {esCuestionario && (
        <section className="cuestionario-editor">
          <div className="cuestionario-editor-encabezado">
            <div>
              <h3>Configuración del cuestionario</h3>
              <p>
                Crea las preguntas y selecciona la respuesta correcta.
              </p>
            </div>
            <ClipboardList size={28} />
          </div>

          <label className="form-label" htmlFor="leccion-nota-minima">
            Nota mínima de aprobación
          </label>

          <div className="auth-input">
            <ClipboardList size={19} />
            <input
              id="leccion-nota-minima"
              className="form-control"
              name="notaMinima"
              type="number"
              min="0"
              max="100"
              step="1"
              required
              placeholder="Ejemplo: 70"
              value={formulario.notaMinima}
              onChange={evento =>
                actualizarCampo('notaMinima', evento.target.value)
              }
            />
          </div>

          {errores.notaMinima && (
            <p className="auth-error">{errores.notaMinima}</p>
          )}

          <div className="cuestionario-lista-editor">
            <div className="cuestionario-lista-titulo">
              <h3>Preguntas</h3>
              <span>{preguntas.length} pregunta(s)</span>
            </div>

            {preguntas.map((pregunta, indice) => (
              <article
                className="cuestionario-pregunta-editor"
                key={indice}
              >
                <div className="cuestionario-pregunta-encabezado">
                  <h4>Pregunta {indice + 1}</h4>

                  {preguntas.length > 1 && (
                    <button
                      type="button"
                      className="cuestionario-eliminar"
                      disabled={guardando}
                      onClick={() => eliminarPregunta(indice)}
                    >
                      <Trash2 size={16} />
                      Eliminar
                    </button>
                  )}
                </div>

                <label className="form-label">
                  Enunciado
                </label>

                <textarea
                  className="form-control auth-textarea"
                  placeholder="Escribe la pregunta..."
                  value={pregunta.enunciado}
                  disabled={guardando}
                  onChange={evento =>
                    actualizarPregunta(
                      indice,
                      'enunciado',
                      evento.target.value
                    )
                  }
                />

                <label className="form-label">
                  Opciones de respuesta
                </label>

                <div className="cuestionario-opciones-editor">
                  {pregunta.opciones.map((opcion, indiceOpcion) => (
                    <div
                      className="cuestionario-opcion-editor"
                      key={indiceOpcion}
                    >
                      <input
                        type="radio"
                        name={`correcta-${indice}`}
                        checked={pregunta.correcta === indiceOpcion}
                        disabled={guardando}
                        aria-label={`Marcar opción ${indiceOpcion + 1} como correcta`}
                        onChange={() =>
                          actualizarPregunta(
                            indice,
                            'correcta',
                            indiceOpcion
                          )
                        }
                      />

                      <input
                        type="text"
                        className="form-control"
                        placeholder={`Respuesta ${indiceOpcion + 1}`}
                        value={opcion}
                        disabled={guardando}
                        onChange={evento =>
                          actualizarOpcion(
                            indice,
                            indiceOpcion,
                            evento.target.value
                          )
                        }
                      />

                      {pregunta.correcta === indiceOpcion && (
                        <span className="cuestionario-correcta">
                          <CircleCheck size={16} />
                          Correcta
                        </span>
                      )}

                      {pregunta.opciones.length > 2 && (
                        <button
                          type="button"
                          className="cuestionario-eliminar-opcion"
                          title="Eliminar opción"
                          aria-label={`Eliminar opción ${indiceOpcion + 1}`}
                          disabled={guardando}
                          onClick={() =>
                            eliminarOpcion(indice, indiceOpcion)
                          }
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="cuestionario-acciones-opciones">
                  {pregunta.opciones.length < 6 && (
                    <button
                      type="button"
                      className="cuestionario-agregar-opcion"
                      disabled={guardando}
                      onClick={() => agregarOpcion(indice)}
                    >
                      <Plus size={15} />
                      Agregar opción
                    </button>
                  )}

                  <span>
                    {pregunta.opciones.length} de 6 opciones
                  </span>
                </div>
              </article>
            ))}
          </div>

          {errores.preguntas && (
            <p className="auth-error">{errores.preguntas}</p>
          )}

          <button
            type="button"
            className="cuestionario-agregar-pregunta"
            disabled={guardando}
            onClick={agregarPregunta}
          >
            <Plus size={18} />
            Agregar otra pregunta
          </button>
        </section>
      )}

      {!esCuestionario && leccion?.videoPath && (
        <>
          <div className="instructor-video-actual">
            <span>Esta lección ya tiene un video guardado.</span>

            <button
              type="button"
              className="instructor-boton"
              onClick={() => setViendoVideo(true)}
            >
              <Eye size={14} />
              Ver video
            </button>
          </div>

          <label className="instructor-checkbox">
            <input
              type="checkbox"
              checked={quitarVideo}
              disabled={Boolean(archivoVideo) || guardando}
              onChange={evento => {
                setQuitarVideo(evento.target.checked)
                onLimpiarError?.()
              }}
            />
            Quitar el video actual
          </label>
        </>
      )}

      {!esCuestionario && (
        <>
          <label className="form-label" htmlFor="leccion-video">
            Video (opcional)
          </label>

          <div className="auth-input instructor-archivo">
            <Video size={19} />
            <input
              ref={inputVideoRef}
              id="leccion-video"
              className="form-control"
              name="video"
              type="file"
              accept=".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime"
              disabled={guardando || quitarVideo}
              onChange={seleccionarVideo}
            />
          </div>

          <span className="instructor-ayuda">
            <BookMarked size={13} />
            MP4, WebM o MOV. Tamaño máximo: 100 MB.
          </span>

          {errores.video && (
            <p className="auth-error">{errores.video}</p>
          )}

          {archivoVideo && (
            <div className="instructor-video-actual">
              <span className="instructor-nombre-archivo">
                Archivo seleccionado: {archivoVideo.name}
              </span>

              <button
                type="button"
                className="instructor-boton"
                onClick={quitarArchivo}
                disabled={guardando}
              >
                Quitar
              </button>
            </div>
          )}
        </>
      )}

      <div className="instructor-form-acciones d-flex flex-wrap align-items-center gap-3">
        <button
          type="submit"
          className="auth-submit"
          disabled={guardando}
        >
          {guardando ? 'Guardando...' : textoBoton}
          {!guardando && <ArrowRight size={18} />}
        </button>

        <button
          type="button"
          className="secondary-button"
          disabled={guardando}
          onClick={() =>
            navigate(`/instructor/cursos/${cursoId}/lecciones`)
          }
        >
          Cancelar
        </button>
      </div>

      {viendoVideo && leccion?.videoPath && (
        <VideoPreview
          key={leccion.videoPath}
          videoPath={leccion.videoPath}
          onCerrar={() => setViendoVideo(false)}
        />
      )}
    </form>
  )
}

export default FormularioLeccion
