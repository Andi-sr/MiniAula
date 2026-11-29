import {
  obtenerEstadisticasCurso
} from '../services/estadisticas.service.js';

export async function consultarEstadisticasCurso(req, res) {
  const estadisticas = await obtenerEstadisticasCurso(req.cursoId);

  return res.status(200).json(estadisticas);
}
