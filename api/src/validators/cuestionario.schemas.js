
import { z } from 'zod';

const camposPregunta = {
    enunciado: z.string()
        .trim()
        .min(5, 'La pregunta debe tener al menos 5 caracteres')
        .max(1000, 'La pregunta es demasiado larga'),

    opciones: z.array(
        z.string()
            .trim()
            .min(1, 'Las opciones no pueden estar vacías')
            .max(300, 'Una opción es demasiado larga')
    )
        .min(2, 'Debes registrar al menos 2 opciones')
        .max(6, 'Puedes registrar como máximo 6 opciones'),

    correcta: z.number()
        .int()
        .min(0)
};

export const crearPreguntaSchema = z.strictObject({
    ...camposPregunta
}).refine(
    datos => datos.correcta < datos.opciones.length,
    {
        message: 'La respuesta correcta no corresponde a una opción',
        path: ['correcta']
    }
);

export const editarPreguntaSchema = crearPreguntaSchema;

// Validar identificador de lección.
export const leccionCuestionarioIdSchema = z.strictObject({
    id: z.coerce.number().int().positive()
});

// Validar identificador de pregunta.
export const preguntaIdSchema = z.strictObject({
    preguntaId: z.coerce.number().int().positive()
});

// Validar orden de preguntas.
export const reordenarPreguntasSchema = z.strictObject({
    preguntaIds: z.array(
        z.number().int().positive()
    )
        .min(1)
        .refine(
            ids => new Set(ids).size === ids.length,
            {
                message: 'No puedes repetir preguntas'
            }
        )
});
