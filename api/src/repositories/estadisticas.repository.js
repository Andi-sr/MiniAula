import { Op, col, fn } from 'sequelize';

import {
  Inscripcion,
  Intento,
  Leccion,
  Progreso
} from '../models/index.js';

export function listarLeccionesParaEstadisticas(cursoId) {
  return Leccion.findAll({
    where: { cursoId },
    attributes: ['id', 'titulo', 'tipo', 'orden'],
    order: [['orden', 'ASC'], ['id', 'ASC']],
    raw: true
  });
}

export function listarInscripcionesParaEstadisticas(cursoId) {
  return Inscripcion.findAll({
    where: { cursoId },
    attributes: ['usuarioId'],
    group: ['usuarioId'],
    raw: true
  });
}

export function listarProgresosCompletadosParaEstadisticas(cursoId, leccionIds) {
  if (!leccionIds.length) return Promise.resolve([]);

  return Progreso.findAll({
    where: {
      cursoId,
      estado: 'completada',
      leccionId: { [Op.in]: leccionIds }
    },
    attributes: ['usuarioId', 'leccionId'],
    group: ['usuarioId', 'leccionId'],
    raw: true
  });
}

export function listarIntentosAgregadosParaEstadisticas(cursoId, leccionIds) {
  if (!leccionIds.length) return Promise.resolve([]);

  return Intento.findAll({
    where: {
      cursoId,
      leccionId: { [Op.in]: leccionIds }
    },
    attributes: [
      'usuarioId',
      'leccionId',
      [fn('COUNT', col('id')), 'totalIntentos'],
      [fn('MAX', col('nota')), 'mejorNota'],
      [fn('MAX', col('aprobado')), 'aprobado']
    ],
    group: ['usuarioId', 'leccionId'],
    raw: true
  });
}
