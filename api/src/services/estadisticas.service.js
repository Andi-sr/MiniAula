import {
  listarIntentosAgregadosParaEstadisticas,
  listarInscripcionesParaEstadisticas,
  listarLeccionesParaEstadisticas,
  listarProgresosCompletadosParaEstadisticas
} from '../repositories/estadisticas.repository.js';

function redondear(valor) {
  if (!Number.isFinite(valor)) return null;
  return Number(valor.toFixed(2));
}

function promedio(valores) {
  if (!valores.length) return null;

  return redondear(
    valores.reduce((total, valor) => total + valor, 0) / valores.length
  );
}

function seleccionarLeccionMasDetencion(estadisticas) {
  let seleccionada = null;

  for (const actual of estadisticas) {
    if (actual.detenidos <= 0) continue;

    if (
      !seleccionada ||
      actual.detenidos > seleccionada.detenidos ||
      (
        actual.detenidos === seleccionada.detenidos &&
        (
          actual.orden < seleccionada.orden ||
          (
            actual.orden === seleccionada.orden &&
            actual.leccionId < seleccionada.leccionId
          )
        )
      )
    ) {
      seleccionada = actual;
    }
  }

  if (!seleccionada) return null;

  return {
    leccionId: seleccionada.leccionId,
    titulo: seleccionada.titulo,
    orden: seleccionada.orden,
    detenidos: seleccionada.detenidos
  };
}

export async function obtenerEstadisticasCurso(cursoId) {
  const [lecciones, inscripciones] = await Promise.all([
    listarLeccionesParaEstadisticas(cursoId),
    listarInscripcionesParaEstadisticas(cursoId)
  ]);

  const idsLecciones = lecciones.map((leccion) => Number(leccion.id));
  const conjuntoLecciones = new Set(idsLecciones);
  const usuariosInscritos = new Set(
    inscripciones
      .map((inscripcion) => Number(inscripcion.usuarioId))
      .filter((usuarioId) => Number.isInteger(usuarioId) && usuarioId > 0)
  );

  const [progresos, intentos] = await Promise.all([
    listarProgresosCompletadosParaEstadisticas(cursoId, idsLecciones),
    listarIntentosAgregadosParaEstadisticas(cursoId, idsLecciones)
  ]);

  const completadasPorUsuario = new Map();

  for (const usuarioId of usuariosInscritos) {
    completadasPorUsuario.set(usuarioId, new Set());
  }

  for (const progreso of progresos) {
    const usuarioId = Number(progreso.usuarioId);
    const leccionId = Number(progreso.leccionId);

    if (
      usuariosInscritos.has(usuarioId) &&
      conjuntoLecciones.has(leccionId)
    ) {
      completadasPorUsuario.get(usuarioId).add(leccionId);
    }
  }

  const gruposIntentos = [];

  for (const intento of intentos) {
    const usuarioId = Number(intento.usuarioId);
    const leccionId = Number(intento.leccionId);

    if (
      !usuariosInscritos.has(usuarioId) ||
      !conjuntoLecciones.has(leccionId)
    ) {
      continue;
    }

    const mejorNotaBruta = Number(intento.mejorNota);
    const mejorNota = Number.isFinite(mejorNotaBruta)
      ? mejorNotaBruta
      : null;
    const aprobado = Number(intento.aprobado) === 1;

    gruposIntentos.push({
      usuarioId,
      leccionId,
      totalIntentos: Number(intento.totalIntentos) || 0,
      mejorNota,
      aprobado
    });

    if (aprobado) {
      completadasPorUsuario.get(usuarioId).add(leccionId);
    }
  }

  const estadisticasLecciones = lecciones.map((leccion) => ({
    leccionId: Number(leccion.id),
    orden: Number(leccion.orden) || 0,
    titulo: leccion.titulo,
    tipo: leccion.tipo,
    llegaron: 0,
    completaron: 0,
    detenidos: 0
  }));

  const porcentajes = [];
  let completaronCurso = 0;

  for (const usuarioId of usuariosInscritos) {
    const completadas = completadasPorUsuario.get(usuarioId) || new Set();
    const cantidadCompletadas = idsLecciones.filter(
      (leccionId) => completadas.has(leccionId)
    ).length;

    if (idsLecciones.length > 0) {
      porcentajes.push(
        (cantidadCompletadas / idsLecciones.length) * 100
      );

      if (cantidadCompletadas === idsLecciones.length) {
        completaronCurso += 1;
      }
    }

    let puedeLlegar = true;

    for (const leccion of estadisticasLecciones) {
      if (!puedeLlegar) continue;

      leccion.llegaron += 1;

      if (completadas.has(leccion.leccionId)) {
        leccion.completaron += 1;
        continue;
      }

      leccion.detenidos += 1;
      puedeLlegar = false;
    }
  }

  const evaluados = new Set();
  const aprobados = new Set();
  const agotaronIntentos = new Set();
  const notas = [];

  for (const grupo of gruposIntentos) {
    evaluados.add(grupo.usuarioId);

    if (grupo.aprobado) {
      aprobados.add(grupo.usuarioId);
    }

    if (grupo.totalIntentos >= 3) {
      agotaronIntentos.add(grupo.usuarioId);
    }

    if (grupo.mejorNota !== null) {
      notas.push(grupo.mejorNota);
    }
  }

  for (const usuarioId of aprobados) {
    agotaronIntentos.delete(usuarioId);
  }

  const notaPromedio = promedio(notas);

  return {
    cursoId: Number(cursoId),
    inscritos: usuariosInscritos.size,
    progresoPromedio: promedio(porcentajes),
    notaPromedio,
    completaronCurso,
    leccionMasDetencion: seleccionarLeccionMasDetencion(
      estadisticasLecciones
    ),
    lecciones: estadisticasLecciones.map((leccion) => ({
      leccionId: leccion.leccionId,
      orden: leccion.orden,
      titulo: leccion.titulo,
      tipo: leccion.tipo,
      llegaron: leccion.llegaron,
      completaron: leccion.completaron,
      detenidos: leccion.detenidos
    })),
    resultados: {
      disponible: gruposIntentos.length > 0,
      evaluados: evaluados.size,
      notaPromedio,
      aprobados: aprobados.size,
      agotaronIntentos: agotaronIntentos.size
    }
  };
}
