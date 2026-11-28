
import { Router } from 'express';

import {
    registrarIntento,
    consultarResultados,
    consultarPreguntasEstudiante
} from '../controllers/intento.controller.js';

import {
    autenticar,
    autorizarRoles
} from '../middlewares/auth.middleware.js';

import { validarBody } from '../middlewares/validar.middleware.js';
import { validarIdLeccion } from '../middlewares/leccion.middleware.js';

import { registrarIntentoSchema } from '../validators/intento.schemas.js';

const router = Router();

// Consultar las preguntas del cuestionario sin exponer las respuestas correctas.
router.get(
    '/lecciones/:id/preguntas',
    autenticar,
    autorizarRoles('estudiante'),
    validarIdLeccion,
    consultarPreguntasEstudiante
);

// Registrar un intento de cuestionario.
router.post(
    '/lecciones/:id/intentos',
    autenticar,
    autorizarRoles('estudiante'),
    validarIdLeccion,
    validarBody(registrarIntentoSchema),
    registrarIntento
);

// Consultar los resultados de los intentos del estudiante.
router.get(
    '/lecciones/:id/intentos',
    autenticar,
    autorizarRoles('estudiante'),
    validarIdLeccion,
    consultarResultados
);

export default router;
