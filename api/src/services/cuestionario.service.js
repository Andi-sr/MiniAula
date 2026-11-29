
import {
  crearPreguntaBD,
  buscarPreguntaPorId,
  listarPreguntasBD,
  actualizarPreguntaBD,
  eliminarPreguntaBD
} from '../repositories/pregunta.repository.js';

import {
  buscarLeccionPorId,
  ejecutarConCursoBloqueado
} from '../repositories/leccion.repository.js';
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
  const leccionInicial = await buscarLeccionPorId(leccionId);
  comprobarLeccion(leccionInicial);
  validarPregunta(datos);

  const pregunta = await ejecutarConCursoBloqueado(
    leccionInicial.cursoId,
    async (curso, transaction) => {
      if (!curso) {
        throw new AppError(404, 'COURSE_NOT_FOUND', 'El curso no existe');
      }

      const leccion = await buscarLeccionPorId(leccionId, transaction);
      comprobarLeccion(leccion);

      const preguntas = await listarPreguntasBD(leccionId, transaction);

      return await crearPreguntaBD({
        leccionId,
        enunciado: datos.enunciado.trim(),
        opciones: datos.opciones.map(opcion => opcion.trim()),
        correcta: datos.correcta,
        orden: Math.max(
          0,
          ...preguntas.map(pregunta => Number(pregunta.orden))
        ) + 1
      }, transaction);
    }
  );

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
  const leccionInicial = await buscarLeccionPorId(leccionId);
  comprobarLeccion(leccionInicial);

  const preguntasOrdenadas = await ejecutarConCursoBloqueado(
    leccionInicial.cursoId,
    async (curso, transaction) => {
      if (!curso) {
        throw new AppError(404, 'COURSE_NOT_FOUND', 'El curso no existe');
      }

      const leccion = await buscarLeccionPorId(leccionId, transaction);
      comprobarLeccion(leccion);

      const preguntas = await listarPreguntasBD(leccionId, transaction);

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

      const porId = new Map(
        preguntas.map(pregunta => [Number(pregunta.id), pregunta])
      );

      const maxOrden = Math.max(
        0,
        ...preguntas.map(pregunta => Number(pregunta.orden))
      );

      for (let i = 0; i < preguntaIds.length; i++) {
        await actualizarPreguntaBD(
          porId.get(Number(preguntaIds[i])),
          { orden: maxOrden + i + 1 },
          transaction
        );
      }

      for (let i = 0; i < preguntaIds.length; i++) {
        await actualizarPreguntaBD(
          porId.get(Number(preguntaIds[i])),
          { orden: i + 1 },
          transaction
        );
      }

      return await listarPreguntasBD(leccionId, transaction);
    }
  );

  return preguntasOrdenadas.map(serializarPregunta);
}
