import { z } from 'zod';

const camposTextoLeccion = {
    titulo: z.string().trim().min(3).max(150),

    contenido: z.string().trim().min(1)
};

const videoPathSchema = z.preprocess(
    valor => valor === '' || valor === 'null' ? null : valor,
    z.null().optional()
);

const notaMinimaSchema = z.preprocess(
    valor => {
        if (valor === '' || valor === null || valor === 'null') {
            return null;
        }

        return typeof valor === 'string' ? Number(valor) : valor;
    },
    z.number()
        .int()
        .min(0, 'La nota mínima no puede ser negativa')
        .max(100, 'La nota mínima no puede superar 100')
        .nullable()
);

export const crearLeccionSchema = z.strictObject({
    ...camposTextoLeccion,
    tipo: z.enum(['contenido', 'cuestionario']).default('contenido'),
    notaMinima: notaMinimaSchema.optional(),
    videoPath: videoPathSchema
}).refine(
    datos => datos.tipo !== 'cuestionario' ||
        (datos.notaMinima !== undefined && datos.notaMinima !== null),
    {
        message: 'La nota mínima es obligatoria para cuestionarios',
        path: ['notaMinima']
    }
);

export const editarLeccionSchema = z
    .strictObject({
        ...camposTextoLeccion,
        notaMinima: notaMinimaSchema,
        videoPath: videoPathSchema
    })
    .partial()
    .refine(
        datos => Object.keys(datos).length > 0,
        { message: 'Debes enviar al menos un campo' }
    );

export const leccionIdSchema = z.strictObject({
    id: z.coerce.number().int().positive()
});

export const leccionRutaSchema = z.object({
    leccionId: z.coerce.number().int().positive()
});

export const reordenarLeccionesSchema = z.strictObject({
    leccionIds: z.array(
        z.number().int().positive()
    ).min(1).refine(
        ids => new Set(ids).size === ids.length,
        { message: 'No puedes repetir lecciones' }
    )
});
