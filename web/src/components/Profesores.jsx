import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Filter,
  GraduationCap,
  Search,
  Users
} from 'lucide-react'

import ErrorMessage from './ErrorMessage'
import { listarProfesores } from '../services/usuario.service'
import { interpretarError } from '../services/errores'

const ORDEN_PREDETERMINADO = 'nombre-asc'
const CURSOS_POR_DEFECTO = 3

function normalizar(texto = '') {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function obtenerIniciales(nombre = '') {
  const partes = nombre.trim().split(/\s+/).filter(Boolean)

  if (partes.length === 0) {
    return '?'
  }

  const primera = partes[0].charAt(0)
  const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0) : ''

  return `${primera}${ultima}`.toUpperCase()
}

function obtenerCursos(profesor) {
  return Array.isArray(profesor?.cursos) ? profesor.cursos : []
}

function obtenerMaterias(cursos) {
  const materias = new Set()

  cursos.forEach((curso) => {
    if (curso?.categoria) {
      materias.add(curso.categoria)
    }
  })

  return Array.from(materias).sort((a, b) =>
    a.localeCompare(b, 'es', { sensitivity: 'base' })
  )
}

function compararNombres(a, b) {
  return String(a?.nombre || '').localeCompare(
    String(b?.nombre || ''),
    'es',
    { sensitivity: 'base' }
  )
}

function Profesores() {
  const [profesores, setProfesores] = useState([])
  const [cargando, setCargando] = useState(true)
  const [errorInfo, setErrorInfo] = useState(null)
  const [intento, setIntento] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [materia, setMateria] = useState('')
  const [orden, setOrden] = useState(ORDEN_PREDETERMINADO)
  const [expandidos, setExpandidos] = useState({})

  useEffect(() => {
    const cargarProfesores = async () => {
      try {
        setCargando(true)
        setErrorInfo(null)

        const datos = await listarProfesores()
        setProfesores(Array.isArray(datos) ? datos : [])
      } catch (error) {
        setProfesores([])
        setErrorInfo(interpretarError(error, 'carga'))
      } finally {
        setCargando(false)
      }
    }

    cargarProfesores()
  }, [intento])

  const reintentar = () => {
    setCargando(true)
    setErrorInfo(null)
    setIntento((valor) => valor + 1)
  }

  const materiasDisponibles = useMemo(() => {
    const categorias = new Set()

    profesores.forEach((profesor) => {
      obtenerCursos(profesor).forEach((curso) => {
        if (curso?.categoria) {
          categorias.add(curso.categoria)
        }
      })
    })

    return Array.from(categorias).sort((a, b) =>
      a.localeCompare(b, 'es', { sensitivity: 'base' })
    )
  }, [profesores])

  const profesoresFiltrados = useMemo(() => {
    const termino = normalizar(busqueda)
    const materiaNormalizada = normalizar(materia)

    const coincidencias = profesores.filter((profesor) => {
      const cursos = obtenerCursos(profesor)

      const coincideMateria =
        !materiaNormalizada ||
        cursos.some(
          (curso) => normalizar(curso?.categoria) === materiaNormalizada
        )

      if (!coincideMateria) {
        return false
      }

      if (!termino) {
        return true
      }

      const textoBuscable = [
        profesor?.nombre,
        ...cursos.flatMap((curso) => [curso?.titulo, curso?.categoria])
      ]
        .map(normalizar)
        .join(' ')

      return textoBuscable.includes(termino)
    })

    return coincidencias.sort((a, b) => {
      if (orden === 'nombre-desc') {
        return compararNombres(b, a)
      }

      if (orden === 'cursos-desc') {
        const diferencia =
          obtenerCursos(b).length - obtenerCursos(a).length

        return diferencia !== 0 ? diferencia : compararNombres(a, b)
      }

      return compararNombres(a, b)
    })
  }, [busqueda, materia, orden, profesores])

  const filtrosActivos =
    busqueda.trim() !== '' ||
    materia !== '' ||
    orden !== ORDEN_PREDETERMINADO

  const limpiarFiltros = () => {
    setBusqueda('')
    setMateria('')
    setOrden(ORDEN_PREDETERMINADO)
    setExpandidos({})
  }

  const alternarExpansion = (id) => {
    setExpandidos((estado) => ({
      ...estado,
      [id]: !estado[id]
    }))
  }

  return (
    <section className="page-section profesores-page">
      <div className="page-heading">
        <h1>Profesores</h1>
        <p>Conoce a los instructores de MiniAula.</p>
      </div>

      {cargando ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Users size={35} />
          </div>
          <p>Cargando profesores...</p>
        </div>
      ) : errorInfo ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Users size={35} />
          </div>
          <h3>No pudimos cargar los profesores.</h3>

          <ErrorMessage
            {...errorInfo}
            onRetry={errorInfo.puedeReintentar ? reintentar : undefined}
          />
        </div>
      ) : profesores.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Users size={35} />
          </div>
          <h3>Profesores</h3>
          <p>Todavía no hay profesores registrados.</p>
        </div>
      ) : (
        <>
          <div className="row g-3 align-items-end profesores-controles">
            <div className="col-12 col-lg-5">
              <label className="visually-hidden" htmlFor="buscarProfesor">
                Buscar profesor o curso
              </label>

              <div className="profesores-campo">
                <Search size={19} />

                <input
                  id="buscarProfesor"
                  type="search"
                  className="form-control w-100"
                  placeholder="Buscar profesor o curso..."
                  value={busqueda}
                  onChange={(evento) => setBusqueda(evento.target.value)}
                />
              </div>
            </div>

            <div className="col-12 col-md-6 col-lg-3">
              <label className="profesores-etiqueta" htmlFor="filtroMateria">
                Filtrar por materia
              </label>

              <div className="profesores-campo">
                <Filter size={18} />

                <select
                  id="filtroMateria"
                  className="form-select w-100"
                  value={materia}
                  onChange={(evento) => setMateria(evento.target.value)}
                >
                  <option value="">Todas las materias</option>
                  {materiasDisponibles.map((categoria) => (
                    <option key={categoria} value={categoria}>
                      {categoria}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="col-12 col-md-6 col-lg-3">
              <label className="profesores-etiqueta" htmlFor="ordenProfesores">
                Ordenar por
              </label>

              <select
                id="ordenProfesores"
                className="form-select profesores-select"
                value={orden}
                onChange={(evento) => setOrden(evento.target.value)}
              >
                <option value="nombre-asc">Nombre A-Z</option>
                <option value="nombre-desc">Nombre Z-A</option>
                <option value="cursos-desc">
                  Mayor cantidad de cursos publicados
                </option>
              </select>
            </div>

            {filtrosActivos && (
              <div className="col-12 col-lg-1 d-flex align-items-end">
                <button
                  type="button"
                  className="profesores-limpiar w-100"
                  onClick={limpiarFiltros}
                >
                  Limpiar filtros
                </button>
              </div>
            )}
          </div>

          <div className="profesores-resultados">
            <p aria-live="polite">
              {profesoresFiltrados.length}{' '}
              {profesoresFiltrados.length === 1
                ? 'profesor encontrado'
                : 'profesores encontrados'}
            </p>
          </div>

          {profesoresFiltrados.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <Search size={35} />
              </div>
              <h3>No encontramos profesores con esos filtros.</h3>

              <button
                type="button"
                className="secondary-button"
                onClick={limpiarFiltros}
              >
                Ver todos los profesores
              </button>
            </div>
          ) : (
            <div className="row g-4 profesores-grid">
              {profesoresFiltrados.map((profesor) => {
                const cursos = obtenerCursos(profesor)
                const materias = obtenerMaterias(cursos)
                const expandido = Boolean(expandidos[profesor.id])
                const cursosVisibles = expandido
                  ? cursos
                  : cursos.slice(0, CURSOS_POR_DEFECTO)
                const listaId = `cursos-profesor-${profesor.id}`

                return (
                  <div
                    className="col-12 col-md-6 col-xl-4 d-flex"
                    key={profesor.id ?? profesor.nombre}
                  >
                    <article className="profesor-card w-100">
                      <div className="d-flex align-items-center gap-3">
                        <div
                          className="profesor-avatar flex-shrink-0"
                          aria-hidden="true"
                        >
                          {obtenerIniciales(profesor.nombre)}
                        </div>

                        <div className="profesor-datos">
                          <h2 className="profesor-nombre mb-1">
                            {profesor.nombre}
                          </h2>
                          <span className="profesor-rol d-inline-flex align-items-center gap-1">
                            <GraduationCap size={14} />
                            Instructor de MiniAula
                          </span>
                        </div>
                      </div>

                      <div className="profesor-divider" />

                      {materias.length > 0 && (
                        <div className="profesor-materias">
                          <span className="profesor-materias-etiqueta">
                            Materias que imparte
                          </span>
                          <div className="d-flex flex-wrap gap-2">
                            {materias.map((categoria) => (
                              <span
                                className="profesor-materia"
                                key={categoria}
                              >
                                {categoria}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <p className="profesor-total d-flex align-items-center gap-2">
                        <BookOpen size={16} />
                        <strong>{cursos.length}</strong>
                        {cursos.length === 1
                          ? ' curso publicado'
                          : ' cursos publicados'}
                      </p>

                      {cursos.length > 0 ? (
                        <>
                          <ul
                            className="profesor-cursos"
                            id={listaId}
                          >
                            {cursosVisibles.map((curso) => (
                              <li className="profesor-curso" key={curso.id}>
                                <div className="profesor-curso-cabecera">
                                  <span className="profesor-curso-titulo">
                                    {curso.titulo}
                                  </span>
                                  {curso.categoria && (
                                    <span className="profesor-curso-categoria">
                                      {curso.categoria}
                                    </span>
                                  )}
                                </div>

                                {curso.descripcion && (
                                  <p className="profesor-curso-descripcion">
                                    {curso.descripcion}
                                  </p>
                                )}

                                <Link
                                  to={`/cursos/${curso.id}`}
                                  className="profesor-ver-curso d-inline-flex align-items-center gap-2"
                                  aria-label={`Ver curso ${curso.titulo}`}
                                >
                                  Ver curso
                                  <ArrowRight size={15} />
                                </Link>
                              </li>
                            ))}
                          </ul>

                          {cursos.length > CURSOS_POR_DEFECTO && (
                            <button
                              type="button"
                              className="profesores-expansion w-100"
                              onClick={() => alternarExpansion(profesor.id)}
                              aria-expanded={expandido}
                              aria-controls={listaId}
                            >
                              {expandido ? 'Mostrar menos' : 'Ver todos sus cursos'}
                              {expandido ? (
                                <ChevronUp size={16} />
                              ) : (
                                <ChevronDown size={16} />
                              )}
                            </button>
                          )}
                        </>
                      ) : (
                        <p className="profesor-cursos-vacio">
                          Aún no tiene cursos publicados.
                        </p>
                      )}
                    </article>
                  </div>
                )
              })}
            </div>
          )}

          <div className="profesores-catalogo-enlace">
            <Link
              to="/catalogo"
              className="secondary-button d-inline-flex align-items-center gap-2"
            >
              Explorar todos los cursos
              <ArrowRight size={15} />
            </Link>
          </div>
        </>
      )}
    </section>
  )
}

export default Profesores
