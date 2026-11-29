
import {
    enviarRespuestas,
    obtenerResultadosCuestionario,
    obtenerPreguntasParaEstudiante
} from '../services/intento.service.js';

// Registrar un intento de cuestionario.
export async function registrarIntento(req, res) {
    const resultado = await enviarRespuestas(
        req.usuario.id,
        req.body.cursoId,
        req.leccionId,
        req.body.respuestas
    );

    return res.status(201).json(resultado);
}

// Consultar los resultados de los intentos.
export async function consultarResultados(req, res) {
    const resultados = await obtenerResultadosCuestionario(
        req.usuario.id,
        req.leccionId
    );

    return res.status(200).json({ resultados });
}

// Consultar preguntas sin exponer las respuestas correctas.
export async function consultarPreguntasEstudiante(req, res) {
    const datos = await obtenerPreguntasParaEstudiante(
        req.usuario.id,
        req.leccionId
    );

    return res.status(200).json({
        preguntas: datos.preguntas,
        notaMinima: datos.notaMinima
    });
}