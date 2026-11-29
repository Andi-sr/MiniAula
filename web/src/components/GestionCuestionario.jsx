import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle,
  ClipboardList,
  Pencil,
  Plus,
  Save,
  Trash2,
  X
} from 'lucide-react'

import FormularioPregunta from './FormularioPregunta'
import ModalConfirmacion from './ModalConfirmacion'
import {
  crearPreguntaCuestionario,
  editarLeccion,
  editarPreguntaCuestionario,
  eliminarPreguntaCuestionario,
  listarPreguntasCuestionario,
  reordenarPreguntasCuestionario
} from '../services/instructor.service'
import { interpretarError } from '../services/errores'
import './Cuestionarios.css'

function crearBorrador(leccion) {
  return {
    titulo: leccion?.titulo || '',
    instrucciones: leccion?.contenido || '',
    notaMinima: leccion?.notaMinima ?? '',
    preguntas: [],
    leccionId: leccion?.id ?? null,
    leccionTitulo: leccion?.titulo || ''
  }
}

function normalizarPregunta(pregunta) {
  return {
    id: pregunta.id ?? null,
    enunciado: pregunta.enunciado || '',
    opciones: Array.isArray(pregunta.opciones) ? [...pregunta.opciones] : [],
    correcta: Number(pregunta.correcta ?? 0),
    orden: Number(pregunta.orden ?? 0)
  }
}

function cuerpoPregunta(pregunta) {
  return {
    enunciado: pregunta.enunciado.trim(),
    opciones: pregunta.opciones.map((opcion) => opcion.trim()),
    correcta: Number(pregunta.correcta)
  }
}

function clavePregunta(pregunta) {
  return JSON.stringify(cuerpoPregunta(pregunta))
}

function GestionCuestionario({ leccion, onCerrar, onActualizado }) {
  const [borrador, setBorrador] = useState(() => crearBorrador(leccion))
  const [originales, setOriginales] = useState(new Map())
  const [eliminadas, setEliminadas] = useState([])
  const [preguntaEditando, setPreguntaEditando] = useState(null)
  const [confirmacion, setConfirmacion] = useState(null)
  const [estado, setEstado] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)

  const cargarPreguntas = useCallback(async () => {
    if (!leccion?.id) return

    try {
      setCargando(true)
      const { data } = await listarPreguntasCuestionario(leccion.id)
      const preguntas = (data.preguntas || []).map(normalizarPregunta)

      setBorrador((actual) => ({ ...actual, preguntas }))
      setOriginales(new Map(
        preguntas.map((pregunta) => [pregunta.id, clavePregunta(pregunta)])
      ))
      setEliminadas([])
    } catch (err) {
      setEstado({
        tipo: 'error',
        mensaje: interpretarError(err, 'carga').mensaje
      })
    } finally {
      setCargando(false)
    }
  }, [leccion])

  useEffect(() => {
    Promise.resolve().then(() => cargarPreguntas())
  }, [cargarPreguntas])

  useEffect(() => {
    const cerrarConEscape = (evento) => {
      if (evento.key === 'Escape' && !preguntaEditando && !confirmacion) {
        onCerrar()
      }
    }

    document.addEventListener('keydown', cerrarConEscape)
    return () => document.removeEventListener('keydown', cerrarConEscape)
  }, [confirmacion, onCerrar, preguntaEditando])

  const abrirNuevaPregunta = () => {
    setEstado(null)
    setPreguntaEditando({ indice: -1, pregunta: null })
  }

  const abrirEdicion = (indice) => {
    setEstado(null)
    setPreguntaEditando({ indice, pregunta: borrador.preguntas[indice] })
  }

  const guardarPregunta = (pregunta) => {
    setBorrador((actual) => {
      const preguntas = [...actual.preguntas]
      const normalizada = normalizarPregunta(pregunta)

      if (preguntaEditando.indice >= 0) {
        preguntas[preguntaEditando.indice] = {
          ...preguntas[preguntaEditando.indice],
          enunciado: normalizada.enunciado,
          opciones: normalizada.opciones,
          correcta: normalizada.correcta
        }
      } else {
        preguntas.push(normalizada)
      }

      return { ...actual, preguntas }
    })

    setPreguntaEditando(null)
    setEstado({
      tipo: 'info',
      mensaje: 'Pregunta lista. Guarda el cuestionario para persistir los cambios.'
    })
  }

  const confirmarEliminacion = () => {
    if (confirmacion === null) return

    const pregunta = borrador.preguntas[confirmacion]

    if (pregunta?.id) {
      setEliminadas((actual) => [...actual, pregunta.id])
    }

    setBorrador((actual) => ({
      ...actual,
      preguntas: actual.preguntas.filter((_, indice) => indice !== confirmacion)
    }))
    setConfirmacion(null)
    setEstado({
      tipo: 'info',
      mensaje: 'Pregunta eliminada. Guarda el cuestionario para persistir los cambios.'
    })
  }

  const moverPregunta = (indice, direccion) => {
    const destino = indice + direccion

    if (destino < 0 || destino >= borrador.preguntas.length) return

    setBorrador((actual) => {
      const preguntas = [...actual.preguntas]
      const temporal = preguntas[indice]
      preguntas[indice] = preguntas[destino]
      preguntas[destino] = temporal

      return { ...actual, preguntas }
    })
  }

  const validar = () => {
    const titulo = borrador.titulo.trim()
    const instrucciones = borrador.instrucciones.trim()
    const nota = Number(borrador.notaMinima)

    if (titulo.length < 3 || titulo.length > 150) {
      return 'El título debe tener entre 3 y 150 caracteres.'
    }

    if (!instrucciones) {
      return 'Agrega una instrucción o contenido para el cuestionario.'
    }

    if (
      borrador.notaMinima === '' ||
      !Number.isInteger(nota) ||
      nota < 0 ||
      nota > 100
    ) {
      return 'La nota mínima debe ser un entero entre 0 y 100.'
    }

    if (borrador.preguntas.length === 0) {
      return 'Agrega al menos una pregunta antes de guardar.'
    }

    for (const pregunta of borrador.preguntas) {
      const cuerpo = cuerpoPregunta(pregunta)

      if (
        cuerpo.enunciado.length < 5 ||
        cuerpo.enunciado.length > 1000
      ) {
        return `La pregunta "${cuerpo.enunciado.slice(0, 40)}" debe tener entre 5 y 1000 caracteres.`
      }

      if (
        cuerpo.opciones.length < 2 ||
        cuerpo.opciones.length > 6 ||
        cuerpo.opciones.some((opcion) => !opcion || opcion.length > 300)
      ) {
        return 'Cada pregunta debe tener entre 2 y 6 opciones válidas.'
      }

      if (
        !Number.isInteger(cuerpo.correcta) ||
        cuerpo.correcta < 0 ||
        cuerpo.correcta >= cuerpo.opciones.length
      ) {
        return 'Revisa la respuesta correcta de cada pregunta.'
      }
    }

    return ''
  }

  const intentarGuardar = async () => {
    setEstado(null)

    const mensajeValidacion = validar()

    if (mensajeValidacion) {
      setEstado({ tipo: 'error', mensaje: mensajeValidacion })
      return
    }

    try {
      setGuardando(true)

      await editarLeccion(leccion.id, {
        titulo: borrador.titulo.trim(),
        contenido: borrador.instrucciones.trim(),
        notaMinima: Number(borrador.notaMinima)
      })

      for (const id of eliminadas) {
        await eliminarPreguntaCuestionario(id)
      }

      const idsFinales = []

      for (const pregunta of borrador.preguntas) {
        const cuerpo = cuerpoPregunta(pregunta)

        if (pregunta.id && originales.get(pregunta.id) !== JSON.stringify(cuerpo)) {
          const { data } = await editarPreguntaCuestionario(pregunta.id, cuerpo)
          idsFinales.push(data.pregunta?.id ?? pregunta.id)
          continue
        }

        if (pregunta.id) {
          idsFinales.push(pregunta.id)
          continue
        }

        const { data } = await crearPreguntaCuestionario(leccion.id, cuerpo)
        idsFinales.push(data.pregunta?.id)
      }

      if (idsFinales.every((id) => id)) {
        await reordenarPreguntasCuestionario(leccion.id, idsFinales)
      }

      const preguntasGuardadas = borrador.preguntas.map((pregunta, indice) => ({
        ...pregunta,
        id: idsFinales[indice] ?? pregunta.id,
        orden: indice + 1
      }))

      setBorrador((actual) => ({ ...actual, preguntas: preguntasGuardadas }))
      setOriginales(new Map(
        preguntasGuardadas.map((pregunta) => [
          pregunta.id,
          clavePregunta(pregunta)
        ])
      ))
      setEliminadas([])
      setEstado({
        tipo: 'exito',
        mensaje: 'Cuestionario guardado correctamente.'
      })
      onActualizado?.()
    } catch (err) {
      setEstado({
        tipo: 'error',
        mensaje: interpretarError(err, 'leccion').mensaje
      })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="cuestionario-overlay">
      <div
        className="cuestionario-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-gestion-cuestionario"
      >
        <header className="cuestionario-modal-header">
          <div>
            <h2 id="titulo-gestion-cuestionario">Cuestionario</h2>
            <p>
              Lección: {borrador.leccionTitulo || ' sin título'}
            </p>
          </div>

          <button
            type="button"
            className="cuestionario-icono"
            aria-label="Cerrar gestión de cuestionario"
            onClick={onCerrar}
          >
            <X size={19} />
          </button>
        </header>

        <div className="cuestionario-modal-body">
          <div className="cuestionario-aviso">
            <ClipboardList size={19} />
            <p>
              Configura la nota mínima y administra las preguntas. Los cambios
              se guardan en el servidor al presionar "Guardar cuestionario".
            </p>
          </div>

          <div className="cuestionario-campos">
            <label>
              Título del cuestionario
              <input
                type="text"
                value={borrador.titulo}
                placeholder={`Cuestionario de ${borrador.leccionTitulo || 'la lección'}`}
                onChange={(evento) => setBorrador((actual) => ({
                  ...actual,
                  titulo: evento.target.value
                }))}
              />
            </label>

            <label>
              Instrucciones
              <textarea
                rows={3}
                value={borrador.instrucciones}
                placeholder="Indicaciones para responder el cuestionario"
                onChange={(evento) => setBorrador((actual) => ({
                  ...actual,
                  instrucciones: evento.target.value
                }))}
              />
            </label>

            <label>
              Nota mínima de aprobación
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                value={borrador.notaMinima}
                placeholder="Ejemplo: 70"
                onChange={(evento) => setBorrador((actual) => ({
                  ...actual,
                  notaMinima: evento.target.value
                }))}
              />
            </label>
          </div>

          <div className="cuestionario-lista">
            <div className="cuestionario-lista-cabecera">
              <div>
                <h3>Preguntas</h3>
                <p>
                  {cargando
                    ? 'Cargando preguntas...'
                    : `${borrador.preguntas.length} en este cuestionario`}
                </p>
              </div>

              <button
                type="button"
                className="cuestionario-boton"
                onClick={abrirNuevaPregunta}
              >
                <Plus size={15} />
                Agregar pregunta
              </button>
            </div>

            {cargando ? (
              <p className="cuestionario-vacio">Cargando preguntas...</p>
            ) : borrador.preguntas.length === 0 ? (
              <p className="cuestionario-vacio">
                Todavía no hay preguntas en este cuestionario.
              </p>
            ) : (
              borrador.preguntas.map((pregunta, indice) => (
                <article key={`${indice}-${pregunta.enunciado}`} className="cuestionario-pregunta-card">
                  <div className="cuestionario-pregunta-cabecera">
                    <h4>
                      {indice + 1}. {pregunta.enunciado}
                    </h4>

                    <div className="cuestionario-pregunta-acciones">
                      <button
                        type="button"
                        className="cuestionario-icono"
                        aria-label={`Subir pregunta ${indice + 1}`}
                        title="Subir pregunta"
                        disabled={indice === 0}
                        onClick={() => moverPregunta(indice, -1)}
                      >
                        <ArrowUp size={15} />
                      </button>

                      <button
                        type="button"
                        className="cuestionario-icono"
                        aria-label={`Bajar pregunta ${indice + 1}`}
                        title="Bajar pregunta"
                        disabled={indice === borrador.preguntas.length - 1}
                        onClick={() => moverPregunta(indice, 1)}
                      >
                        <ArrowDown size={15} />
                      </button>

                      <button
                        type="button"
                        className="cuestionario-icono"
                        aria-label={`Editar pregunta ${indice + 1}`}
                        title="Editar pregunta"
                        onClick={() => abrirEdicion(indice)}
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        type="button"
                        className="cuestionario-icono peligro"
                        aria-label={`Eliminar pregunta ${indice + 1}`}
                        title="Eliminar pregunta"
                        onClick={() => setConfirmacion(indice)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <ul>
                    {pregunta.opciones.map((opcion, indiceOpcion) => (
                      <li
                        key={`${indiceOpcion}-${opcion}`}
                        className={indiceOpcion === pregunta.correcta ? 'correcta' : ''}
                      >
                        {opcion}
                        {indiceOpcion === pregunta.correcta && (
                          <CheckCircle size={14} />
                        )}
                      </li>
                    ))}
                  </ul>
                </article>
              ))
            )}
          </div>

          {estado && (
            <div className={`cuestionario-estado ${estado.tipo}`}>
              {estado.tipo === 'error'
                ? <AlertCircle size={18} />
                : estado.tipo === 'exito'
                  ? <CheckCircle size={18} />
                  : <ClipboardList size={18} />}
              <p>{estado.mensaje}</p>
            </div>
          )}
        </div>

        <footer className="cuestionario-modal-footer">
          <button
            type="button"
            className="secondary-button"
            onClick={onCerrar}
          >
            <X size={16} />
            Cerrar
          </button>

          <button
            type="button"
            className="primary-button"
            disabled={guardando || cargando}
            onClick={intentarGuardar}
          >
            <Save size={16} />
            {guardando ? 'Guardando...' : 'Guardar cuestionario'}
          </button>
        </footer>

        {preguntaEditando && (
          <div className="cuestionario-overlay interno">
            <div className="cuestionario-modal interno" role="dialog" aria-modal="true">
              <header className="cuestionario-modal-header">
                <div>
                  <h2>
                    {preguntaEditando.indice >= 0
                      ? 'Editar pregunta'
                      : 'Nueva pregunta'}
                  </h2>
                  <p>Define enunciado, opciones y respuesta correcta.</p>
                </div>
              </header>

              <FormularioPregunta
                key={preguntaEditando.indice}
                pregunta={preguntaEditando.pregunta}
                onGuardar={guardarPregunta}
                onCancelar={() => setPreguntaEditando(null)}
              />
            </div>
          </div>
        )}

        <ModalConfirmacion
          abierto={confirmacion !== null}
          titulo="Eliminar pregunta"
          mensaje="¿Eliminar esta pregunta del cuestionario?"
          confirmarTexto="Eliminar"
          onConfirmar={confirmarEliminacion}
          onCancelar={() => setConfirmacion(null)}
        />
      </div>
    </div>
  )
}

export default GestionCuestionario
