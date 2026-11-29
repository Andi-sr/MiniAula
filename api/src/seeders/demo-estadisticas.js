
/**
 * MiniAula - Seeder de demostración para estadísticas
 *
 * Guardar en: api/src/seeders/demo-estadisticas.js
 * Ejecutar desde api:
 *   node src/seeders/demo-estadisticas.js
 *
 * No elimina registros existentes.
 * Crea 3 cursos, 6 estudiantes y 29 intentos de examen.
 */

import bcrypt from 'bcrypt';
import sequelize from '../config/database.js';
import {
  Usuario,
  Curso,
  Leccion,
  Pregunta,
  Inscripcion,
  Progreso,
  Intento
} from '../models/index.js';

const CLAVE = process.env.MINIAULA_SEED_PASSWORD;

const DIA = 24 * 60 * 60 * 1000;
const fechaHace = (dias) =>
  new Date(Date.now() - dias * DIA);

// ================================================
// 1. USUARIOS DE DEMOSTRACION
// ================================================

const PERSONAS = [
  {
    nombre: 'Valeria Montes (DEMO)',
    email: 'demo.profesor1@miniaula.test',
    rol: 'instructor'
  },
  {
    nombre: 'Ricardo Salinas (DEMO)',
    email: 'demo.profesor2@miniaula.test',
    rol: 'instructor'
  },
  {
    nombre: 'Elena Ruiz (DEMO)',
    email: 'demo.alumna1@miniaula.test',
    rol: 'estudiante'
  },
  {
    nombre: 'Bruno Flores (DEMO)',
    email: 'demo.alumno2@miniaula.test',
    rol: 'estudiante'
  },
  {
    nombre: 'Carla Soto (DEMO)',
    email: 'demo.alumna3@miniaula.test',
    rol: 'estudiante'
  },
  {
    nombre: 'Diego Paz (DEMO)',
    email: 'demo.alumno4@miniaula.test',
    rol: 'estudiante'
  },
  {
    nombre: 'Emma Vargas (DEMO)',
    email: 'demo.alumna5@miniaula.test',
    rol: 'estudiante'
  },
  {
    nombre: 'Fabio Ríos (DEMO)',
    email: 'demo.alumno6@miniaula.test',
    rol: 'estudiante'
  }
];

// ================================================
// 2. CURSOS, LECCIONES Y PREGUNTAS
// ================================================

const CURSOS = [
  {
    clave: 'mat',
    titulo: 'DEMO | Matemáticas y lógica',
    descripcion:
      'Curso de primaria sobre números, sumas, restas y multiplicaciones.',
    categoria: 'Matemáticas',
    nivel: 'Primaria',
    instructor: 'demo.profesor1@miniaula.test',

    lecciones: [
      {
        titulo: 'DEMO - Números del 1 al 100',
        contenido:
          'Los números permiten contar, comparar y ordenar. Por ejemplo, 23 es mayor que 19 y menor que 30.'
      },
      {
        titulo: 'DEMO - Sumar paso a paso',
        contenido:
          'Sumar es reunir cantidades. Para calcular 7 + 5, añadimos cinco a siete y obtenemos 12.'
      },
      {
        titulo: 'DEMO - Restas cotidianas',
        contenido:
          'Restar es quitar o encontrar una diferencia. Si tenías 15 lápices y prestaste 6, ahora tienes 9.'
      },
      {
        titulo: 'DEMO - Multiplicar con grupos',
        contenido:
          'Multiplicar significa juntar grupos iguales. Cuatro grupos de tres objetos suman 12.'
      }
    ],

    cuestionario: {
      titulo: 'DEMO - Evaluación de matemáticas',
      contenido:
        'Responde las cinco preguntas. Necesitas 70 puntos para aprobar y tienes tres intentos.',
      notaMinima: 70,
      preguntas: [
        {
          enunciado: '¿Cuánto es 7 + 5?',
          opciones: ['10', '11', '12', '13'],
          correcta: 2
        },
        {
          enunciado: '¿Cuánto es 15 - 6?',
          opciones: ['8', '9', '10', '11'],
          correcta: 1
        },
        {
          enunciado: '¿Cuánto es 4 × 3?',
          opciones: ['7', '9', '12', '16'],
          correcta: 2
        },
        {
          enunciado: '¿Cuál es el número mayor?',
          opciones: ['19', '23', '17', '21'],
          correcta: 1
        },
        {
          enunciado: '¿Cuánto es 20 ÷ 5?',
          opciones: ['2', '3', '4', '5'],
          correcta: 2
        }
      ]
    }
  },

  {
    clave: 'ciencias',
    titulo: 'DEMO | Ciencias y naturaleza',
    descripcion:
      'Curso sobre seres vivos, cuerpo humano, plantas y animales.',
    categoria: 'Ciencias Naturales',
    nivel: 'Primaria',
    instructor: 'demo.profesor2@miniaula.test',

    lecciones: [
      {
        titulo: 'DEMO - Seres vivos',
        contenido:
          'Los seres vivos necesitan agua y energía. Las plantas, los animales y los seres humanos cumplen funciones vitales.'
      },
      {
        titulo: 'DEMO - Nuestro cuerpo',
        contenido:
          'El corazón bombea la sangre, los pulmones permiten respirar y el cerebro coordina funciones.'
      },
      {
        titulo: 'DEMO - Partes de las plantas',
        contenido:
          'Las raíces absorben agua, el tallo sostiene la planta y las hojas captan energía de la luz.'
      },
      {
        titulo: 'DEMO - Animales y hábitats',
        contenido:
          'Los hábitats son los lugares donde viven los seres vivos. Los peces viven en el agua.'
      }
    ],

    cuestionario: {
      titulo: 'DEMO - Evaluación de ciencias',
      contenido:
        'Responde cinco preguntas sobre animales, plantas y el cuerpo humano.',
      notaMinima: 70,
      preguntas: [
        {
          enunciado: '¿Qué órgano bombea la sangre?',
          opciones: [
            'Pulmón',
            'Cerebro',
            'Corazón',
            'Estómago'
          ],
          correcta: 2
        },
        {
          enunciado: '¿Qué parte de la planta absorbe agua?',
          opciones: [
            'Flor',
            'Raíz',
            'Fruto',
            'Semilla'
          ],
          correcta: 1
        },
        {
          enunciado:
            '¿Cuál de estos animales vive principalmente en el agua?',
          opciones: [
            'Gato',
            'Gallina',
            'Pez',
            'Caballo'
          ],
          correcta: 2
        },
        {
          enunciado: '¿Qué necesitamos para respirar?',
          opciones: [
            'Aire',
            'Arena',
            'Piedras',
            'Plástico'
          ],
          correcta: 0
        },
        {
          enunciado: '¿Qué ser vivo puede realizar fotosíntesis?',
          opciones: [
            'Perro',
            'Árbol',
            'Pez',
            'Mariposa'
          ],
          correcta: 1
        }
      ]
    }
  },

  {
    clave: 'lengua',
    titulo: 'DEMO | Lengua y lectura',
    descripcion:
      'Curso sobre vocales, sílabas, oraciones y comprensión lectora.',
    categoria: 'Lenguaje',
    nivel: 'Primaria',
    instructor: 'demo.profesor1@miniaula.test',

    lecciones: [
      {
        titulo: 'DEMO - Las vocales',
        contenido:
          'Las vocales del español son a, e, i, o, u. Se combinan con consonantes para formar sílabas.'
      },
      {
        titulo: 'DEMO - Sílabas y palabras',
        contenido:
          'Las palabras se dividen en sílabas. Por ejemplo, pe-lo-ta tiene tres sílabas.'
      },
      {
        titulo: 'DEMO - Formar oraciones',
        contenido:
          'Una oración comunica una idea completa. Comienza con mayúscula y suele terminar con punto.'
      },
      {
        titulo: 'DEMO - Comprender cuentos',
        contenido:
          'Para comprender un cuento, identifica los personajes, el lugar y los acontecimientos.'
      }
    ],

    cuestionario: {
      titulo: 'DEMO - Evaluación de lengua',
      contenido:
        'Responde cinco preguntas sobre lectura y escritura.',
      notaMinima: 70,
      preguntas: [
        {
          enunciado: '¿Cuál de estas letras es vocal?',
          opciones: ['B', 'D', 'A', 'G'],
          correcta: 2
        },
        {
          enunciado:
            '¿Cuántas sílabas tiene la palabra pelota?',
          opciones: ['Dos', 'Tres', 'Cuatro', 'Una'],
          correcta: 1
        },
        {
          enunciado: '¿Cómo debe empezar una oración?',
          opciones: [
            'Con número',
            'Con mayúscula',
            'Con coma',
            'Sin letras'
          ],
          correcta: 1
        },
        {
          enunciado:
            '¿Qué signo suele cerrar una oración afirmativa?',
          opciones: [
            'Punto',
            'Coma',
            'Guion',
            'Dos puntos'
          ],
          correcta: 0
        },
        {
          enunciado:
            '¿Qué pregunta ayuda a comprender un cuento?',
          opciones: [
            '¿Cuánto pesa?',
            '¿Qué personaje aparece?',
            '¿Cuánto cuesta?',
            '¿Qué marca tiene?'
          ],
          correcta: 1
        }
      ]
    }
  }
];

// ================================================
// 3. HISTORIAL DE CADA ESTUDIANTE
// ================================================

// contenido: lecciones de contenido completadas (0 a 4)
// intentos: cantidad de preguntas correctas en cada
// intento del cuestionario, de un total de cinco.
//
// Ejemplo: [2, 4] = primer intento 40%,
// segundo intento 80% y cuestionario aprobado.

const ESCENARIOS = [
  {
    email: 'demo.alumna1@miniaula.test',
    cursos: {
      mat: {
        contenido: 4,
        intentos: [2, 4]
      },
      ciencias: {
        contenido: 4,
        intentos: [5]
      },
      lengua: {
        contenido: 2,
        intentos: []
      }
    }
  },
  {
    email: 'demo.alumno2@miniaula.test',
    cursos: {
      mat: {
        contenido: 4,
        intentos: [0, 2, 3]
      },
      ciencias: {
        contenido: 3,
        intentos: []
      },
      lengua: {
        contenido: 4,
        intentos: [1, 3, 5]
      }
    }
  },
  {
    email: 'demo.alumna3@miniaula.test',
    cursos: {
      mat: {
        contenido: 2,
        intentos: []
      },
      ciencias: {
        contenido: 4,
        intentos: [2, 5]
      },
      lengua: {
        contenido: 4,
        intentos: [4]
      }
    }
  },
  {
    email: 'demo.alumno4@miniaula.test',
    cursos: {
      mat: {
        contenido: 4,
        intentos: [5]
      },
      ciencias: {
        contenido: 4,
        intentos: [0, 1, 3]
      },
      lengua: {
        contenido: 1,
        intentos: []
      }
    }
  },
  {
    email: 'demo.alumna5@miniaula.test',
    cursos: {
      mat: {
        contenido: 4,
        intentos: [1, 2]
      },
      ciencias: {
        contenido: 4,
        intentos: [2, 3, 4]
      },
      lengua: {
        contenido: 4,
        intentos: [0, 2, 3]
      }
    }
  },
  {
    email: 'demo.alumno6@miniaula.test',
    cursos: {
      mat: {
        contenido: 4,
        intentos: [1, 3, 4]
      },
      ciencias: {
        contenido: 0,
        intentos: []
      },
      lengua: {
        contenido: 4,
        intentos: [1, 4]
      }
    }
  }
];

// ================================================
// 4. FUNCIONES DE PROTECCION
// ================================================

const nuevos = {
  usuarios: 0,
  cursos: 0,
  lecciones: 0,
  preguntas: 0,
  inscripciones: 0,
  progresos: 0,
  intentos: 0
};

function verificar(condicion, mensaje) {
  if (!condicion) {
    throw new Error(mensaje);
  }
}

function mismoJSON(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

async function comprobarTablas() {
  const tablas = await sequelize
    .getQueryInterface()
    .showAllTables();

  const nombres = new Set(
    tablas.map((t) =>
      typeof t === 'string'
        ? t
        : (t.tableName ?? String(t))
    )
  );

  const necesarias = [
    'usuarios',
    'cursos',
    'lecciones',
    'preguntas',
    'inscripciones',
    'progresos',
    'intentos_cuestionario'
  ];

  const faltantes = necesarias.filter(
    (nombre) => !nombres.has(nombre)
  );

  verificar(
    faltantes.length === 0,
    `Faltan tablas: ${faltantes.join(', ')}. Ejecuta pnpm db:migrate.`
  );
}

// ================================================
// 5. CREAR O REUTILIZAR USUARIOS DEMO
// ================================================

async function crearUsuarios(transaction) {
  const usuarios = new Map();
  let hash;

  for (const datos of PERSONAS) {
    let usuario = await Usuario.findOne({
      where: { email: datos.email },
      transaction
    });

    if (usuario) {
      verificar(
        usuario.rol === datos.rol,
        `El correo ${datos.email} ya existe con otro rol.`
      );
    } else {
      if (!hash) {
        hash = await bcrypt.hash(CLAVE, 12);
      }

      usuario = await Usuario.create(
        {
          ...datos,
          passwordHash: hash
        },
        { transaction }
      );

      nuevos.usuarios++;
    }

    usuarios.set(datos.email, usuario);
  }

  return usuarios;
}

// ================================================
// 6. CREAR O REUTILIZAR CURSOS
// ================================================

async function crearCurso(datos, instructor, transaction) {
  let curso = await Curso.findOne({
    where: { titulo: datos.titulo },
    transaction
  });

  if (curso) {
    verificar(
      Number(curso.instructorId) === Number(instructor.id),
      `El curso ${datos.titulo} pertenece a otro instructor.`
    );

    verificar(
      curso.estado === 'publicado',
      `El curso ${datos.titulo} ya existe pero no está publicado.`
    );
  } else {
    curso = await Curso.create(
      {
        titulo: datos.titulo,
        descripcion: datos.descripcion,
        categoria: datos.categoria,
        nivel: datos.nivel,
        estado: 'publicado',
        instructorId: instructor.id
      },
      { transaction }
    );

    nuevos.cursos++;
  }

  return curso;
}

// ================================================
// 7. CREAR LECCIONES
// ================================================

async function crearLeccion(
  curso,
  datos,
  tipo,
  orden,
  transaction
) {
  let leccion = await Leccion.findOne({
    where: {
      cursoId: curso.id,
      titulo: datos.titulo
    },
    transaction
  });

  if (leccion) {
    verificar(
      leccion.tipo === tipo &&
        Number(leccion.orden) === orden,
      `La lección ${datos.titulo} ya existe con otro tipo u orden.`
    );

    if (tipo === 'cuestionario') {
      verificar(
        Number(leccion.notaMinima) ===
          Number(datos.notaMinima),
        `La nota mínima de ${datos.titulo} fue modificada.`
      );
    }
  } else {
    leccion = await Leccion.create(
      {
        cursoId: curso.id,
        titulo: datos.titulo,
        contenido: datos.contenido,
        tipo,
        orden,
        notaMinima:
          tipo === 'cuestionario'
            ? datos.notaMinima
            : null,
        videoUrl: null,
        videoPath: null
      },
      { transaction }
    );

    nuevos.lecciones++;
  }

  return leccion;
}

// ================================================
// 8. CREAR PREGUNTAS
// ================================================

async function crearPregunta(
  leccion,
  datos,
  orden,
  transaction
) {
  let pregunta = await Pregunta.findOne({
    where: {
      leccionId: leccion.id,
      enunciado: datos.enunciado
    },
    transaction
  });

  if (pregunta) {
    verificar(
      Number(pregunta.orden) === orden &&
        Number(pregunta.correcta) === datos.correcta &&
        mismoJSON(pregunta.opciones, datos.opciones),
      `La pregunta ${datos.enunciado} fue modificada.`
    );
  } else {
    pregunta = await Pregunta.create(
      {
        leccionId: leccion.id,
        enunciado: datos.enunciado,
        opciones: datos.opciones,
        correcta: datos.correcta,
        orden
      },
      { transaction }
    );

    nuevos.preguntas++;
  }

  return pregunta;
}

// ================================================
// 9. PREPARAR LOS TRES CURSOS
// ================================================

async function prepararCursos(usuarios, transaction) {
  const mapa = new Map();

  for (const datos of CURSOS) {
    const instructor = usuarios.get(datos.instructor);

    const curso = await crearCurso(
      datos,
      instructor,
      transaction
    );

    const contenidos = [];

    for (const [i, leccion] of datos.lecciones.entries()) {
      const creada = await crearLeccion(
        curso,
        leccion,
        'contenido',
        i + 1,
        transaction
      );

      contenidos.push(creada);
    }

    const cuestionario = await crearLeccion(
      curso,
      datos.cuestionario,
      'cuestionario',
      5,
      transaction
    );

    const totalLecciones = await Leccion.count({
      where: { cursoId: curso.id },
      transaction
    });

    verificar(
      totalLecciones === 5,
      `El curso ${curso.titulo} tiene ${totalLecciones} lecciones; se esperaban cinco.`
    );

    const preguntas = [];

    for (
      const [i, pregunta] of
      datos.cuestionario.preguntas.entries()
    ) {
      const creada = await crearPregunta(
        cuestionario,
        pregunta,
        i + 1,
        transaction
      );

      preguntas.push(creada);
    }

    const totalPreguntas = await Pregunta.count({
      where: { leccionId: cuestionario.id },
      transaction
    });

    verificar(
      totalPreguntas === 5,
      `El cuestionario ${cuestionario.titulo} no tiene cinco preguntas.`
    );

    mapa.set(datos.clave, {
      curso,
      contenidos,
      cuestionario,
      preguntas
    });
  }

  return mapa;
}

// ================================================
// 10. INSCRIBIR ESTUDIANTES
// ================================================

async function inscribir(
  estudiante,
  curso,
  indiceEstudiante,
  indiceCurso,
  transaction
) {
  let inscripcion = await Inscripcion.findOne({
    where: {
      usuarioId: estudiante.id,
      cursoId: curso.id
    },
    transaction
  });

  if (!inscripcion) {
    inscripcion = await Inscripcion.create(
      {
        usuarioId: estudiante.id,
        cursoId: curso.id,
        fechaInscripcion: fechaHace(
          42 - indiceEstudiante * 2 - indiceCurso
        )
      },
      { transaction }
    );

    nuevos.inscripciones++;
  }

  return inscripcion;
}

// ================================================
// 11. REGISTRAR LECCIONES COMPLETADAS
// ================================================

async function completar(
  estudiante,
  curso,
  leccion,
  fecha,
  transaction
) {
  const existente = await Progreso.findOne({
    where: {
      usuarioId: estudiante.id,
      leccionId: leccion.id
    },
    transaction
  });

  if (existente) {
    verificar(
      Number(existente.cursoId) === Number(curso.id) &&
        existente.estado === 'completada',
      `El progreso de la lección ${leccion.id} no es compatible.`
    );

    return;
  }

  await Progreso.create(
    {
      usuarioId: estudiante.id,
      cursoId: curso.id,
      leccionId: leccion.id,
      estado: 'completada',
      fechaInicio: new Date(
        fecha.getTime() - 60 * 60 * 1000
      ),
      fechaFinalizacion: fecha
    },
    { transaction }
  );

  nuevos.progresos++;
}

// ================================================
// 12. CONSTRUIR RESPUESTAS DE CUESTIONARIO
// ================================================

function generarRespuestas(
  preguntas,
  cantidadCorrectas
) {
  return preguntas.map((pregunta, indice) => {
    const correcta = Number(pregunta.correcta);
    const cantidadOpciones = pregunta.opciones.length;

    return {
      preguntaId: pregunta.id,
      respuesta:
        indice < cantidadCorrectas
          ? correcta
          : (correcta + 1) % cantidadOpciones
    };
  });
}

// ================================================
// 13. REGISTRAR INTENTOS Y CALIFICACIONES
// ================================================

async function registrarIntentos(
  estudiante,
  estructura,
  plan,
  indiceEstudiante,
  indiceCurso,
  transaction
) {
  const {
    curso,
    cuestionario,
    preguntas
  } = estructura;

  const existentes = await Intento.findAll({
    where: {
      usuarioId: estudiante.id,
      leccionId: cuestionario.id
    },
    order: [['numeroIntento', 'ASC']],
    transaction
  });

  if (existentes.length > 0) {
    // No duplicar intentos en la segunda ejecución.
    return existentes.some((i) => i.aprobado);
  }

  verificar(
    plan.length <= 3,
    `Demasiados intentos para ${estudiante.email}.`
  );

  let aprobadoAntes = false;

  for (
    const [indice, cantidadCorrectas] of plan.entries()
  ) {
    verificar(
      !aprobadoAntes,
      'No se puede intentar después de aprobar.'
    );

    verificar(
      Number.isInteger(cantidadCorrectas) &&
        cantidadCorrectas >= 0 &&
        cantidadCorrectas <= preguntas.length,
      'Cantidad de aciertos inválida.'
    );

    const respuestas = generarRespuestas(
      preguntas,
      cantidadCorrectas
    );

    const aciertos = respuestas.filter(
      (respuesta, i) =>
        respuesta.respuesta ===
        Number(preguntas[i].correcta)
    ).length;

    const nota = Number(
      ((aciertos / preguntas.length) * 100).toFixed(2)
    );

    const aprobado =
      nota >= Number(cuestionario.notaMinima ?? 70);

    await Intento.create(
      {
        usuarioId: estudiante.id,
        cursoId: curso.id,
        leccionId: cuestionario.id,
        numeroIntento: indice + 1,
        respuestas,
        nota,
        aprobado,
        fecha: fechaHace(
          15 - indiceEstudiante - indiceCurso - indice
        )
      },
      { transaction }
    );

    nuevos.intentos++;

    if (aprobado) {
      aprobadoAntes = true;
    }
  }

  return aprobadoAntes;
}

// ================================================
// 14. GENERAR ACTIVIDAD DE LOS SEIS ESTUDIANTES
// ================================================

async function generarActividad(
  usuarios,
  cursos,
  transaction
) {
  for (
    const [indiceEstudiante, escenario] of
    ESCENARIOS.entries()
  ) {
    const estudiante = usuarios.get(escenario.email);

    for (
      const [indiceCurso, datos] of
      CURSOS.entries()
    ) {
      const estructura = cursos.get(datos.clave);

      const {
        curso,
        contenidos,
        cuestionario
      } = estructura;

      const plan = escenario.cursos[datos.clave];

      verificar(
        Number.isInteger(plan.contenido) &&
          plan.contenido >= 0 &&
          plan.contenido <= 4,
        'Número de lecciones completadas inválido.'
      );

      verificar(
        plan.intentos.length === 0 ||
          plan.contenido === 4,
        'Un estudiante no puede rendir sin completar las cuatro lecciones previas.'
      );

      await inscribir(
        estudiante,
        curso,
        indiceEstudiante,
        indiceCurso,
        transaction
      );

      for (let i = 0; i < plan.contenido; i++) {
        await completar(
          estudiante,
          curso,
          contenidos[i],
          fechaHace(
            32 -
              indiceEstudiante * 2 -
              indiceCurso -
              i
          ),
          transaction
        );
      }

      const aprobado = await registrarIntentos(
        estudiante,
        estructura,
        plan.intentos,
        indiceEstudiante,
        indiceCurso,
        transaction
      );

      if (aprobado) {
        await completar(
          estudiante,
          curso,
          cuestionario,
          fechaHace(
            10 - indiceEstudiante - indiceCurso
          ),
          transaction
        );
      }
    }
  }
}

// ================================================
// 15. MOSTRAR RESULTADOS E IDS REALES
// ================================================

async function mostrarResultados(cursos) {
  console.log('\nIDS PARA POSTMAN:');

  console.table(
    [...cursos.entries()].map(([clave, info]) => ({
      curso: clave,
      cursoId: info.curso.id,
      cuestionarioId: info.cuestionario.id,
      primeraLeccionId: info.contenidos[0].id
    }))
  );

  console.log('\nPREGUNTAS PARA POSTMAN:');

  console.table(
    [...cursos.entries()].flatMap(
      ([clave, info]) =>
        info.preguntas.map((pregunta, i) => ({
          curso: clave,
          orden: i + 1,
          preguntaId: pregunta.id,
          correcta: pregunta.correcta
        }))
    )
  );

  console.log('\nESTADISTICAS REGISTRADAS:');

  const resumen = [];

  for (const { curso } of cursos.values()) {
    const inscritos = await Inscripcion.count({
      where: { cursoId: curso.id }
    });

    const progresos = await Progreso.count({
      where: {
        cursoId: curso.id,
        estado: 'completada'
      }
    });

    const intentos = await Intento.count({
      where: { cursoId: curso.id }
    });

    resumen.push({
      cursoId: curso.id,
      titulo: curso.titulo,
      inscritos,
      progresos,
      intentos
    });
  }

  console.table(resumen);

  console.log('\nREGISTROS NUEVOS:');
  console.table(nuevos);

  console.log('\nCUENTAS PARA INICIAR SESION:');
  console.table(
    PERSONAS.map(({ email, rol }) => ({
      email,
      rol
    }))
  );
}

// ================================================
// 16. EJECUTAR EL SEEDER
// ================================================

async function main() {
  try {
    verificar(
      typeof CLAVE === 'string' &&
        CLAVE.length >= 8,
      'Debes establecer MINIAULA_SEED_PASSWORD con al menos 8 caracteres.'
    );

    await sequelize.authenticate();

    console.log('Conexion a MySQL correcta.');

    await comprobarTablas();

    let cursos;

    // Transacción: si falla, revierte las inserciones.
    await sequelize.transaction(async (transaction) => {
      const usuarios = await crearUsuarios(
        transaction
      );

      cursos = await prepararCursos(
        usuarios,
        transaction
      );

      await generarActividad(
        usuarios,
        cursos,
        transaction
      );
    });

    console.log(
      '\nSEEDER DEMO COMPLETADO CORRECTAMENTE.'
    );

    await mostrarResultados(cursos);

    console.log(
      '\nNo se eliminaron registros existentes.'
    );
  } catch (error) {
    console.error(
      '\nERROR AL EJECUTAR EL SEEDER:'
    );

    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();
