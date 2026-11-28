
import { Intento } from '../models/index.js';

export async function crearIntentoBD(datos, transaction) {
  return await Intento.create(datos, { transaction });
}

export async function listarIntentosBD(usuarioId, leccionId, transaction) {
  return await Intento.findAll({
    where: { usuarioId, leccionId },
    order: [['numeroIntento', 'ASC']],
    transaction
  });
}

export async function buscarMejorIntentoBD(usuarioId, leccionId, transaction) {
  return await Intento.findOne({
    where: { usuarioId, leccionId },
    order: [['nota', 'DESC'], ['numeroIntento', 'ASC']],
    transaction
  });
}

export async function buscarIntentoAprobadoBD(usuarioId, leccionId, transaction) {
  return await Intento.findOne({
    where: {
      usuarioId,
      leccionId,
      aprobado: true
    },
    transaction
  });
}
