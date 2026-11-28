
import sequelize from '../config/database.js';

import {
    buscarCursoPorId
} from '../repositories/curso.repository.js';

import {
    buscarInscripcion,
    buscarCursoConBloqueo
} from '../repositories/inscripcion.repository.js';

import {
    crearIntentoBD,
    listarIntentosBD,
    buscarMejorIntentoBD,
    buscarIntentoAprobadoBD
} from '../repositories/intento.repository.js';

import {
    Leccion,
    Pregunta,
    Progreso
} from '../models/index.js';

import { AppError } from '../utils/app-error.js';

async function comprobarAcceso(
    usuarioId,
    cursoId,
    leccionId,
    transaction = null
) {
    const curso = await buscarCursoPorId(cursoId, transaction);

    if (!curso || curso.estado !== 'publicado') {
        throw new AppError(
            404,
            'COURSE_NOT_AVAILABLE',
            'El curso no está disponible'
        );
    }

    const inscripcion = await buscarInscripcion(
        usuarioId,
        cursoId,
        transaction
    );

    if (!inscripcion) {
        throw new AppError(
            403,
            'NOT_ENROLLED',
            'Debes inscribirte en el curso'
        );
    }

    const leccion = await Leccion.findByPk(leccionId, {
        transaction
    });

    if (
        !leccion ||
        Number(leccion.cursoId) !== Number(cursoId) ||
        leccion.tipo !== 'cuestionario'
    ) {
        throw new AppError(
            404,
            'QUIZ_NOT_FOUND',
            'El cuestionario no existe en este curso'
        );
    }

    const leccionesAnteriores = await Leccion.findAll({
        where: { cursoId },
        order: [['orden', 'ASC']],
        transaction
    });

    for (const anterior of leccionesAnteriores) {
        if (Number(anterior.orden) >= Number(leccion.orden)) {
            break;
        }

        if (anterior.tipo === 'contenido') {
            const progreso = await Progreso.findOne({
                where: {
                    usuarioId,
                    cursoId,
                    leccionId: anterior.id,
                    estado: 'completada'
                },
                transaction
            });

            if (!progreso) {
                throw new AppError(
                    403,
                    'LESSON_LOCKED',
                    'Primero debes completar las lecciones anteriores'
                );
            }
        }

        if (anterior.tipo === 'cuestionario') {
            const aprobado = await buscarIntentoAprobadoBD(
                usuarioId,
                anterior.id,
                transaction
            );

            if (!aprobado) {
                throw new AppError(
                    403,
                    'QUIZ_LOCKED',
                    'Debes aprobar el cuestionario anterior'
                );
            }
        }
    }

    return { curso, leccion };
}

async function registrarProgresoCuestionario(
    usuarioId,
    cursoId,
    leccionId,
    transaction
) {
    const progresoExistente = await Progreso.findOne({
        where: {
            usuarioId,
            leccionId
        },
        transaction
    });

    const fechaActual = new Date();

    if (progresoExistente) {
        if (progresoExistente.estado !== 'completada') {
            await progresoExistente.update({
                estado: 'completada',
                fechaFinalizacion: fechaActual
            }, { transaction });
        }

        return;
    }

    await Progreso.create({
        usuarioId,
        cursoId,
        leccionId,
        estado: 'completada',
        fechaInicio: fechaActual,
        fechaFinalizacion: fechaActual
    }, { transaction });
}

export async function enviarRespuestas(
    usuarioId,
    cursoId,
    leccionId,
    respuestas
) {
    const transaction = await sequelize.transaction();

    try {
        await buscarCursoConBloqueo(cursoId, transaction);

        const { leccion } = await comprobarAcceso(
            usuarioId,
            cursoId,
            leccionId,
            transaction
        );

        if (!Array.isArray(respuestas) || respuestas.length === 0) {
            throw new AppError(
                422,
                'INVALID_ANSWERS',
                'Debes enviar las respuestas del cuestionario'
            );
        }

        const preguntas = await Pregunta.findAll({
            where: { leccionId },
            order: [['orden', 'ASC']],
            transaction
        });

        if (preguntas.length === 0) {
            throw new AppError(
                409,
                'QUIZ_WITHOUT_QUESTIONS',
                'El cuestionario todavía no tiene preguntas'
            );
        }

        if (respuestas.length !== preguntas.length) {
            throw new AppError(
                422,
                'INCOMPLETE_ANSWERS',
                'Debes responder todas las preguntas'
            );
        }

        const respuestasMap = new Map();

        for (const respuesta of respuestas) {
            if (
                !Number.isInteger(Number(respuesta.preguntaId)) ||
                !Number.isInteger(respuesta.respuesta)
            ) {
                throw new AppError(
                    422,
                    'INVALID_ANSWER',
                    'Una o más respuestas tienen un formato inválido'
                );
            }

            if (respuestasMap.has(Number(respuesta.preguntaId))) {
                throw new AppError(
                    422,
                    'DUPLICATE_ANSWER',
                    'No puedes responder dos veces la misma pregunta'
                );
            }

            respuestasMap.set(
                Number(respuesta.preguntaId),
                respuesta.respuesta
            );
        }

        for (const pregunta of preguntas) {
            if (!respuestasMap.has(Number(pregunta.id))) {
                throw new AppError(
                    422,
                    'MISSING_ANSWER',
                    'Falta responder una pregunta'
                );
            }

            const respuesta = respuestasMap.get(Number(pregunta.id));

            if (
                respuesta < 0 ||
                respuesta >= pregunta.opciones.length
            ) {
                throw new AppError(
                    422,
                    'INVALID_OPTION',
                    'Seleccionaste una opción inválida'
                );
            }
        }

        const intentos = await listarIntentosBD(
            usuarioId,
            leccionId,
            transaction
        );

        const intentoAprobado = await buscarIntentoAprobadoBD(
            usuarioId,
            leccionId,
            transaction
        );

        if (intentoAprobado) {
            throw new AppError(
                409,
                'QUIZ_ALREADY_PASSED',
                'Ya aprobaste este cuestionario'
            );
        }

        if (intentos.length >= 3) {
            throw new AppError(
                409,
                'MAX_ATTEMPTS_REACHED',
                'Ya alcanzaste el máximo de 3 intentos'
            );
        }

        let correctas = 0;

        for (const pregunta of preguntas) {
            if (
                respuestasMap.get(Number(pregunta.id)) ===
                Number(pregunta.correcta)
            ) {
                correctas++;
            }
        }

        const nota = Number(
            ((correctas / preguntas.length) * 100).toFixed(2)
        );

        const notaMinima = Number(leccion.notaMinima ?? 60);
        const aprobado = nota >= notaMinima;

        const numeroIntento = intentos.length + 1;

        const intento = await crearIntentoBD({
            usuarioId,
            cursoId,
            leccionId,
            numeroIntento,
            respuestas: preguntas.map(pregunta => ({
                preguntaId: pregunta.id,
                respuesta: respuestasMap.get(Number(pregunta.id))
            })),
            nota,
            aprobado
        }, transaction);

        // Si aprueba, registrar también la lección como completada.
        if (aprobado) {
            await registrarProgresoCuestionario(
                usuarioId,
                cursoId,
                leccionId,
                transaction
            );
        }

        const mejorIntento = await buscarMejorIntentoBD(
            usuarioId,
            leccionId,
            transaction
        );

        await transaction.commit();

        return {
            mensaje: aprobado
                ? '¡Felicidades! Aprobaste el cuestionario'
                : 'No alcanzaste la nota mínima',
            intento: {
                id: intento.id,
                numero: numeroIntento,
                nota,
                aprobado
            },
            mejorNota: Number(mejorIntento.nota),
            intentosRealizados: numeroIntento,
            intentosRestantes: 3 - numeroIntento
        };

    } catch (error) {
        await transaction.rollback();
        throw error;
    }
}

export async function obtenerResultadosCuestionario(
    usuarioId,
    leccionId
) {
    const leccion = await Leccion.findByPk(leccionId);

    if (!leccion || leccion.tipo !== 'cuestionario') {
        throw new AppError(
            404,
            'QUIZ_NOT_FOUND',
            'El cuestionario no existe'
        );
    }

    await comprobarAcceso(
        usuarioId,
        leccion.cursoId,
        leccionId
    );

    const intentos = await listarIntentosBD(
        usuarioId,
        leccionId
    );

    const mejorIntento = await buscarMejorIntentoBD(
        usuarioId,
        leccionId
    );

    return {
        intentosRealizados: intentos.length,
        intentosRestantes: Math.max(0, 3 - intentos.length),
        mejorNota: mejorIntento
            ? Number(mejorIntento.nota)
            : null,
        aprobado: intentos.some(intento => intento.aprobado),
        intentos: intentos.map(intento => ({
            id: intento.id,
            numero: intento.numeroIntento,
            nota: Number(intento.nota),
            aprobado: intento.aprobado,
            fecha: intento.fecha
        }))
    };
}

export async function obtenerPreguntasParaEstudiante(
    usuarioId,
    leccionId
) {
    const leccion = await Leccion.findByPk(leccionId);

    if (!leccion) {
        throw new AppError(
            404,
            'QUIZ_NOT_FOUND',
            'El cuestionario no existe'
        );
    }

    await comprobarAcceso(
        usuarioId,
        leccion.cursoId,
        leccionId
    );

    const preguntas = await Pregunta.findAll({
        where: { leccionId },
        order: [['orden', 'ASC']]
    });

    return preguntas.map(pregunta => ({
        id: pregunta.id,
        enunciado: pregunta.enunciado,
        opciones: pregunta.opciones,
        orden: pregunta.orden
    }));
}
