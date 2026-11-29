import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BarChart3,
  BookOpen,
  CheckCircle,
  ClipboardList,
  GraduationCap,
  TrendingUp,
  Users
} from 'lucide-react'

import { listarTodosCursosInstructor } from '../../services/instructor.service'
import { obtenerEstadisticasInstructor } from '../../services/estadisticas.service'
import { esSesionExpirada, interpretarError } from '../../services/errores'
import ErrorMessage from '../../components/ErrorMessage'
import { useAuth } from '../../context/AuthContext'
import './EstadisticasInstructor.css'

const TARJETAS_RESUMEN = [
  { clave: 'inscritos', etiqueta: 'Estudiantes inscritos', Icono: Users },
  { clave: 'progresoPromedio', etiqueta: 'Progreso promedio', Icono: TrendingUp },
  { clave: 'notaPromedio', etiqueta: 'Nota promedio', Icono: GraduationCap },
  { clave: 'completaronCurso', etiqueta: 'Completaron el curso', Icono: CheckCircle }
]

const TARJETAS_RESULTADOS = [
  { clave: 'evaluados', etiqueta: 'Estudiantes evaluados' },
  { clave: 'notaPromedio', etiqueta: 'Nota promedio' },
  { clave: 'aprobados', etiqueta: 'Aprobados' },
  { clave: 'agotaronIntentos', etiqueta: 'Agotaron intentos' }
]

function valorEstadistica(estadisticas, clave) {
  if (!estadisticas) return '—'

  const valor = estadisticas[clave]

  if (valor === null || valor === undefined) {
    return clave === 'notaPromedio' ? 'Sin evaluaciones' : 'Sin datos'
  }

  return clave === 'progresoPromedio' || clave === 'notaPromedio'
    ? `${valor}%`
    : valor
}

function TarjetaEstadistica({ etiqueta, valor, Icono }) {
  return (
    <article className="estadistica-card">
      <div className="estadistica-card-icono">
        <Icono size={21} />
      </div>
      <p>{etiqueta}</p>
      <strong>{valor}</strong>
    </article>
  )
}

function BarraLeccion({ leccion, maximo, destacada }) {
  const llegaron = leccion.llegaron ?? 0
  const ancho = maximo > 0 ? Math.max(4, Math.round((llegaron / maximo) * 100)) : 0

  return (
    <div className={`estadistica-leccion${destacada ? ' destacada' : ''}`}>
      <div className="estadistica-leccion-cabecera">
        <span>
          Lección {leccion.orden ?? '—'}: {leccion.titulo}
        </span>
        <strong>{llegaron}</strong>
      </div>

      <div className="estadistica-barra">
        <span style={{ width: `${ancho}%` }}></span>
      </div>

      <small>
        Completaron: {leccion.completaron ?? 0} · Se detuvieron:{' '}
        {leccion.detenidos ?? 0}
      </small>
    </div>
  )
}

function EstadisticasInstructor() {
  const { cerrarSesion } = useAuth()

  const [cursos, setCursos] = useState([])
  const [cursoSeleccionado, setCursoSeleccionado] = useState('')
  const [cargandoCursos, setCargandoCursos] = useState(true)
  const [errorCursos, setErrorCursos] = useState(null)

  const [estadisticas, setEstadisticas] = useState(null)
  const [cargandoEstadisticas, setCargandoEstadisticas] = useState(false)
  const [errorEstadisticas, setErrorEstadisticas] = useState(null)
  const [intentoEstadisticas, setIntentoEstadisticas] = useState(0)
  const controladorRef = useRef(null)

  const cargarCursos = useCallback(async () => {
    try {
      setCargandoCursos(true)
      setErrorCursos(null)

      const respuesta = await listarTodosCursosInstructor()
      setCursos(respuesta.cursos)
    } catch (err) {
      if (esSesionExpirada(err)) {
        cerrarSesion()
        return
      }

      setCursos([])
      setErrorCursos(interpretarError(err, 'carga'))
    } finally {
      setCargandoCursos(false)
    }
  }, [cerrarSesion])

  useEffect(() => {
    Promise.resolve().then(() => cargarCursos())
  }, [cargarCursos])

  const cursoActivoId = useMemo(() => {
    const existe = cursos.some(
      (curso) => String(curso.id) === String(cursoSeleccionado)
    )

    return existe ? cursoSeleccionado : cursos[0]?.id || ''
  }, [cursos, cursoSeleccionado])

  const cursoActivo = cursos.find(
    (curso) => String(curso.id) === String(cursoActivoId)
  )

  useEffect(() => {
    if (!cursoActivoId) return undefined

    const controlador = new AbortController()
    let activo = true

    controladorRef.current?.abort()
    controladorRef.current = controlador

    Promise.resolve()
      .then(() => {
        setEstadisticas(null)
        setCargandoEstadisticas(true)
        setErrorEstadisticas(null)

        return obtenerEstadisticasInstructor(cursoActivoId, {
          signal: controlador.signal
        })
      })
      .then((datos) => {
        if (activo) setEstadisticas(datos)
      })
      .catch((err) => {
        if (!activo || controlador.signal.aborted) return

        if (esSesionExpirada(err)) {
          cerrarSesion()
          return
        }

        setEstadisticas(null)
        setErrorEstadisticas(interpretarError(err, 'carga'))
      })
      .finally(() => {
        if (activo) setCargandoEstadisticas(false)
      })

    return () => {
      activo = false
      controlador.abort()

      if (controladorRef.current === controlador) {
        controladorRef.current = null
      }
    }
  }, [cursoActivoId, cerrarSesion, intentoEstadisticas])

  const lecciones = estadisticas?.lecciones || []
  const maximoLecciones = lecciones.reduce(
    (maximo, leccion) => Math.max(maximo, leccion.llegaron || 0),
    0
  )
  const idLeccionMasDetencion = estadisticas?.leccionMasDetencion?.leccionId
  const sinEvaluaciones = !estadisticas?.resultados?.disponible

  const reintentarEstadisticas = useCallback(() => {
    setIntentoEstadisticas((intento) => intento + 1)
  }, [])

  return (
    <section className="catalogo-page estadisticas-page">
      <div className="instructor-encabezado">
        <div className="page-heading">
          <h1>Estadísticas de mis cursos</h1>
          <p>
            Consulta el progreso de tus estudiantes y descubre dónde necesitan
            más apoyo.
          </p>
        </div>
      </div>

      {cargandoCursos ? (
        <div className="catalogo-estado">
          <div className="catalogo-cargando"></div>
          <p>Cargando tus cursos...</p>
        </div>
      ) : errorCursos ? (
        <ErrorMessage
          {...errorCursos}
          onRetry={errorCursos.puedeReintentar ? cargarCursos : undefined}
        />
      ) : cursos.length === 0 ? (
        <div className="catalogo-estado">
          <BookOpen size={40} />
          <h3>Todavía no tienes cursos</h3>
          <p>Crea un curso para comenzar a consultar sus estadísticas.</p>
        </div>
      ) : (
        <>
          <div className="estadisticas-selector">
            <label htmlFor="curso-estadisticas">Curso</label>
            <select
              id="curso-estadisticas"
              value={cursoActivoId}
              onChange={(evento) => setCursoSeleccionado(evento.target.value)}
            >
              {cursos.map((curso) => (
                <option key={curso.id} value={curso.id}>
                  {curso.titulo}
                </option>
              ))}
            </select>
          </div>

          {cargandoEstadisticas ? (
            <div className="catalogo-estado">
              <div className="catalogo-cargando"></div>
              <p>Cargando estadísticas de {cursoActivo?.titulo || 'este curso'}...</p>
            </div>
          ) : errorEstadisticas ? (
            <ErrorMessage
              {...errorEstadisticas}
              onRetry={
                errorEstadisticas.puedeReintentar
                  ? reintentarEstadisticas
                  : undefined
              }
            />
          ) : !estadisticas ? (
            <div className="catalogo-estado">
              <p>No hay estadísticas disponibles para este curso.</p>
            </div>
          ) : (
            <>
              <div className="estadisticas-tarjetas">
                {TARJETAS_RESUMEN.map(({ clave, etiqueta, Icono }) => (
                  <TarjetaEstadistica
                    key={clave}
                    etiqueta={etiqueta}
                    valor={valorEstadistica(estadisticas, clave)}
                    Icono={Icono}
                  />
                ))}
              </div>

              <section className="estadisticas-seccion">
                <div className="estadisticas-seccion-titulo">
                  <BarChart3 size={22} />
                  <div>
                    <h2>Estudiantes por lección</h2>
                    <p>Avance real del curso, lección por lección.</p>
                  </div>
                </div>

                {estadisticas.inscritos === 0 ? (
                  <p className="estadisticas-vacio">
                    Todavía no hay estudiantes inscritos en este curso.
                  </p>
                ) : lecciones.length > 0 ? (
                  <div className="estadisticas-lecciones">
                    {lecciones.map((leccion) => (
                      <BarraLeccion
                        key={leccion.leccionId || leccion.titulo}
                        leccion={leccion}
                        maximo={maximoLecciones}
                        destacada={leccion.leccionId === idLeccionMasDetencion}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="estadisticas-vacio">
                    Este curso todavía no tiene lecciones registradas.
                  </p>
                )}

                {estadisticas.leccionMasDetencion && (
                  <div className="estadisticas-disminucion">
                    <TrendingUp size={19} />
                    <p>
                      {estadisticas.leccionMasDetencion.detenidos} estudiantes
                      {' '}se detuvieron en la lección{' '}
                      {estadisticas.leccionMasDetencion.orden ?? '—'} (
                      {estadisticas.leccionMasDetencion.titulo}).
                    </p>
                  </div>
                )}
              </section>

              <section className="estadisticas-seccion">
                <div className="estadisticas-seccion-titulo">
                  <ClipboardList size={22} />
                  <div>
                    <h2>Resultados de evaluaciones</h2>
                    <p>Resumen agregado, sin notas individuales.</p>
                  </div>
                </div>

                {sinEvaluaciones ? (
                  <p className="estadisticas-vacio">Sin evaluaciones</p>
                ) : (
                  <div className="estadisticas-resultados">
                    {TARJETAS_RESULTADOS.map(({ clave, etiqueta }) => (
                      <div key={clave} className="estadisticas-resultado">
                        <span>{etiqueta}</span>
                        <strong>
                          {estadisticas.resultados[clave] === null ||
                          estadisticas.resultados[clave] === undefined
                            ? clave === 'notaPromedio'
                              ? 'Sin evaluaciones'
                              : '—'
                            : clave === 'notaPromedio'
                              ? `${estadisticas.resultados[clave]}%`
                              : estadisticas.resultados[clave]}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}
    </section>
  )
}

export default EstadisticasInstructor
