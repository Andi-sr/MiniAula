
import sequelize from '../config/database.js';

import {
  crearPreguntaBD,
  buscarPreguntaPorId,
  listarPreguntasBD,
  actualizarPreguntaBD,
  eliminarPreguntaBD
} from '../repositories/pregunta.repository.js';

import { buscarLeccionPorId } from '../repositories/leccion.repository.js';
import { AppError } from '../utils/app-error.js';

function comprobarLeccion(leccion) {
  if (!leccion) {
    throw new AppError(404, 'LESSON_NOT_FOUND', 'La lección no existe');
  }

  if (leccion.tipo !== 'cuestionario') {
    throw new AppError(
      409,
      'INVALID_LESSON_TYPE',
      'Esta lección no es un cuestionario'
    );
  }
}

function validarPregunta(datos) {
  const { enunciado, opciones, correcta } = datos;

  if (typeof enunciado !== 'string' || enunciado.trim().length < 5) {
    throw new AppError(
      422,
      'INVALID_QUESTION',
      'El enunciado debe tener al menos 5 caracteres'
    );
  }

  if (
    !Array.isArray(opciones) ||
    opciones.length < 2 ||
    opciones.length > 6 ||
    opciones.some(opcion => typeof opcion !== 'string' || !opcion.trim())
  ) {
    throw new AppError(
      422,
      'INVALID_OPTIONS',
      'La pregunta debe tener entre 2 y 6 opciones válidas'
    );
  }

  if (
    !Number.isInteger(correcta) ||
    correcta < 0 ||
    correcta >= opciones.length
  ) {
    throw new AppError(
      422,
      'INVALID_CORRECT_ANSWER',
      'La respuesta correcta no es válida'
    );
  }
}

function serializarPregunta(pregunta) {
  return {
    id: pregunta.id,
    leccionId: pregunta.leccionId,
    enunciado: pregunta.enunciado,
    opciones: pregunta.opciones,
    correcta: pregunta.correcta,
    orden: pregunta.orden
  };
}

export async function crearPregunta(leccionId, datos) {
  const leccion = await buscarLeccionPorId(leccionId);
  comprobarLeccion(leccion);
  validarPregunta(datos);

  const preguntas = await listarPreguntasBD(leccionId);

  const pregunta = await crearPreguntaBD({
    leccionId,
    enunciado: datos.enunciado.trim(),
    opciones: datos.opciones.map(opcion => opcion.trim()),
    correcta: datos.correcta,
    orden: preguntas.length + 1
  });

  return serializarPregunta(pregunta);
}

export async function obtenerPreguntas(leccionId) {
  const leccion = await buscarLeccionPorId(leccionId);
  comprobarLeccion(leccion);

  const preguntas = await listarPreguntasBD(leccionId);

  return preguntas.map(serializarPregunta);
}

export async function modificarPregunta(preguntaId, datos) {
  const pregunta = await buscarPreguntaPorId(preguntaId);

  if (!pregunta) {
    throw new AppError(
      404,
      'QUESTION_NOT_FOUND',
      'La pregunta no existe'
    );
  }

  const leccion = await buscarLeccionPorId(pregunta.leccionId);
  comprobarLeccion(leccion);
  validarPregunta(datos);

  await actualizarPreguntaBD(pregunta, {
    enunciado: datos.enunciado.trim(),
    opciones: datos.opciones.map(opcion => opcion.trim()),
    correcta: datos.correcta
  });

  return serializarPregunta(pregunta);
}

export async function borrarPregunta(preguntaId) {
  const pregunta = await buscarPreguntaPorId(preguntaId);

  if (!pregunta) {
    throw new AppError(
      404,
      'QUESTION_NOT_FOUND',
      'La pregunta no existe'
    );
  }

  const leccion = await buscarLeccionPorId(pregunta.leccionId);
  comprobarLeccion(leccion);

  await eliminarPreguntaBD(pregunta);

  return true;
}

export async function reordenarPreguntas(leccionId, preguntaIds) {
  const leccion = await buscarLeccionPorId(leccionId);
  comprobarLeccion(leccion);

  const preguntas = await listarPreguntasBD(leccionId);

  if (
    !Array.isArray(preguntaIds) ||
    preguntaIds.length !== preguntas.length ||
    new Set(preguntaIds).size !== preguntaIds.length
  ) {
    throw new AppError(
      422,
      'INVALID_QUESTION_ORDER',
      'Debes enviar todas las preguntas sin repetir identificadores'
    );
  }

  const idsExistentes = preguntas.map(pregunta => pregunta.id);

  const todosExisten = preguntaIds.every(id =>
    idsExistentes.includes(id)
  );

  if (!todosExisten) {
    throw new AppError(
      422,
      'INVALID_QUESTION_ORDER',
      'El orden contiene preguntas que no pertenecen a esta lección'
    );
  }

  const transaction = await sequelize.transaction();

  try {
    for (let i = 0; i < preguntaIds.length; i++) {
      const pregunta = preguntas.find(
        item => item.id === preguntaIds[i]
      );

      await actualizarPreguntaBD(
        pregunta,
        { orden: i + 1 },
        transaction
      );
    }

    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }

  return await obtenerPreguntas(leccionId);
}
