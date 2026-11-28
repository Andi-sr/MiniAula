
import { z } from 'zod';

export const registrarIntentoSchema = z.strictObject({
  cursoId: z.coerce.number().int().positive(),

  respuestas: z.array(
    z.strictObject({
      preguntaId: z.number().int().positive(),
      respuesta: z.number().int().nonnegative()
    })
  ).min(1)
});

export const consultarIntentoSchema = z.strictObject({
  id: z.coerce.number().int().positive()
});
