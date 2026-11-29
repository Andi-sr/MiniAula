
import api from './api';

export const MAX_INTENTOS = 3;

function numeroSeguro(valor, porDefecto = null) {
    const numero = Number(valor);

    return Number.isFinite(numero) ? numero : porDefecto;
}

function textoSeguro(valor, porDefecto = '') {
    return typeof valor === 'string' ? valor : porDefecto;
}

function enteroPositivo(valor) {
    const numero = Number(valor);

    return Number.isInteger(numero) && numero > 0
        ? numero
        : null;
}

// Obtener preguntas y resultados del cuestionario.
export async function obtenerCuestionario(leccionId) {
    const idLeccion = enteroPositivo(leccionId);

    if (!idLeccion) {
        throw new Error('El identificador de la lección no es válido.');
    }

    const [respuestaPreguntas, respuestaResultados] = await Promise.all([
        api.get(`/intentos/lecciones/${idLeccion}/preguntas`),
        api.get(`/intentos/lecciones/${idLeccion}/intentos`)
    ]);

    return {
        preguntas: respuestaPreguntas.data.preguntas || [],
        notaMinima: numeroSeguro(
            respuestaPreguntas.data.notaMinima
        ),
        resultados: respuestaResultados.data.resultados || null
    };
}

// Consultar los resultados de los intentos.
export async function consultarResultados(leccionId) {
    const idLeccion = enteroPositivo(leccionId);

    if (!idLeccion) {
        throw new Error('El identificador de la lección no es válido.');
    }

    const { data } = await api.get(
        `/intentos/lecciones/${idLeccion}/intentos`
    );

    return data.resultados || null;
}

// Enviar las respuestas al backend.
export async function enviarRespuestas({
    cursoId,
    leccionId,
    respuestas
}) {
    const idCurso = enteroPositivo(cursoId);
    const idLeccion = enteroPositivo(leccionId);

    if (!idCurso || !idLeccion) {
        throw new Error('Los identificadores del curso o la lección no son válidos.');
    }

    const respuestasBackend = Object.entries(respuestas || {})
        .map(([preguntaId, opcionId]) => ({
            preguntaId: enteroPositivo(preguntaId),
            respuesta: numeroSeguro(opcionId, -1) - 1
        }))
        .filter(respuesta =>
            respuesta.preguntaId !== null &&
            respuesta.respuesta >= 0
        );

    const { data } = await api.post(
        `/intentos/lecciones/${idLeccion}/intentos`,
        {
            cursoId: idCurso,
            respuestas: respuestasBackend
        }
    );

    return data;
}

// Adaptar los datos recibidos del backend.

export function adaptarCuestionario(datos) {
    if (!datos || !Array.isArray(datos.preguntas)) {
        return null;
    }

    const resultados = datos.resultados || {};

    const preguntas = datos.preguntas.map(pregunta => ({
        id: pregunta.id,
        enunciado: textoSeguro(pregunta.enunciado),

        opciones: Array.isArray(pregunta.opciones)
            ? pregunta.opciones.map((opcion, indice) => ({
                id: indice + 1,
                texto: typeof opcion === 'string'
                    ? opcion
                    : textoSeguro(
                        opcion?.texto ?? opcion?.label ?? opcion?.nombre
                    )
            }))
            : [],

        orden: numeroSeguro(pregunta.orden, 0)
    }));

    const intentosRealizados = numeroSeguro(
        resultados.intentosRealizados,
        0
    );

    return {
        id: datos.leccion?.id ?? null,

        titulo: textoSeguro(
            datos.leccion?.titulo,
            'Cuestionario'
        ),

        cursoTitulo: textoSeguro(datos.cursoTitulo),

        notaMinima: numeroSeguro(
            datos.notaMinima ??
            resultados.notaMinima ??
            datos.leccion?.notaMinima
        ),

        intentosRealizados,

        intentoActual: Math.min(
            intentosRealizados + 1,
            MAX_INTENTOS
        ),

        maxIntentos: MAX_INTENTOS,

        intentosRestantes: numeroSeguro(
            resultados.intentosRestantes,
            MAX_INTENTOS - intentosRealizados
        ),

        mejorNota: numeroSeguro(resultados.mejorNota),

        aprobado: resultados.aprobado === true,

        intentos: Array.isArray(resultados.intentos)
            ? resultados.intentos
            : [],

        preguntas
    };
}

// Adaptar el resultado de un intento.
export function adaptarResultado(datos) {
    if (!datos) {
        return null;
    }

    const aprobado = typeof datos.intento?.aprobado === 'boolean'
        ? datos.intento.aprobado
        : null;

    return {
        nota: numeroSeguro(
            datos.intento?.nota ?? datos.nota
        ),

        aprobado,

        mejorNota: numeroSeguro(datos.mejorNota),

        notaMinima: numeroSeguro(datos.notaMinima),

        intentosUtilizados: numeroSeguro(
            datos.intentosRealizados ?? datos.intento?.numero
        ),

        intentosRestantes: numeroSeguro(
            datos.intentosRestantes
        ),

        mensaje: textoSeguro(
            datos.mensaje,
            'Resultado recibido del servidor.'
        ),

        puedeSiguiente: aprobado === true,
        siguienteLeccionId: null
    };
}
