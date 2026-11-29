# MiniAula Primaria

Proyecto final de Ingeniería Web II — Gestión 2026-2.

## Integrantes

- Andrea Sanchez Rivero
- Ana Cristina Vaca

## Descripción

MiniAula Primaria es una plataforma educativa donde los instructores pueden crear cursos, lecciones y cuestionarios.

Los estudiantes pueden inscribirse, visualizar lecciones, resolver evaluaciones, consultar sus calificaciones y seguir su progreso académico.

## Tecnologías utilizadas

- **Frontend:** React + Vite
- **Backend:** Node.js + Express
- **Base de datos:** MySQL + Sequelize
- **Autenticación:** JWT
- **Contenedores:** Docker + Docker Compose
- **Control de versiones:** Git y GitHub

## Estructura del proyecto

```text
MiniAula/
├── api/                 # Backend y migraciones
│   ├── migrations/
│   └── src/
│       └── seeders/     # Datos iniciales
├── web/                 # Frontend React
├── postman/             # Pruebas de la API
├── docker-compose.yml
├── .env.example
└── README.md
```

## Requisitos

Para ejecutar todo con Docker:

- Docker Desktop instalado e iniciado.

Para ejecutar el frontend y backend desde VS Code:

- Node.js 22 o superior.
- pnpm 11.
- Docker Desktop para MySQL.

## Configuración de las variables de entorno

Antes de ejecutar el proyecto, es necesario configurar las variables de entorno.

### 1. Configuración de Docker

Desde la carpeta principal de MiniAula, copia el archivo `.env.example`:

Abre `.env` y configura

Reemplaza los valores de ejemplo por tus propias contraseñas y secreto JWT.

### 2. Configuración del backend local

Si vas a ejecutar Express desde VS Code, crea también `api/.env`:

**Importante:** `DB_PASSWORD` debe coincidir con la contraseña configurada en el `.env` principal.

El puerto `3307` se utiliza para conectar Express desde Windows a MySQL en Docker. Dentro de Docker, MySQL utiliza el puerto `3306`.

Los archivos `.env` contienen credenciales privadas y no deben subirse a GitHub.

## Levantar el proyecto con Docker

Desde la carpeta principal:

```powershell
docker compose up --build -d
```

Comprobar los contenedores:

```powershell
docker compose ps
```

La aplicación estará disponible en:

- **Frontend:** http://localhost:8080
- **Backend:** http://localhost:3000/api/health

Al iniciar la API en Docker, las migraciones pendientes se ejecutan automáticamente.

Para detener los contenedores sin eliminar los datos:

```powershell
docker compose down
```

## Ejecutar el proyecto en desarrollo

Este método permite trabajar con React y Express desde VS Code, utilizando MySQL en Docker.

### 1. Iniciar MySQL

Desde la raíz del proyecto:

```powershell
docker compose up -d db
```

### 2. Instalar las dependencias

```powershell
corepack enable
corepack prepare pnpm@11.17.0 --activate

pnpm install
```

### 3. Ejecutar las migraciones

```powershell
cd api

pnpm db:migrate
```

Para comprobar su estado:

```powershell
pnpm db:migrate:status
```

### 4. Iniciar el backend

Desde la carpeta `api`:

```powershell
pnpm start
```

API disponible en:

http://localhost:3000/api/health

### 5. Iniciar el frontend

Abre otra terminal y ejecuta desde la raíz del proyecto:

```powershell
cd web

pnpm dev
```

Frontend disponible en:

http://localhost:5173

## Datos iniciales de prueba

El proyecto incluye un seeder de demostración para generar:

- 2 instructores.
- 6 estudiantes.
- 3 cursos publicados.
- 5 lecciones por curso.
- 1 cuestionario por curso.
- Preguntas y respuestas.
- Inscripciones y progresos.
- Calificaciones, aprobaciones e intentos reprobados.

El seeder se encuentra en:

`api/src/seeders/demo-estadisticas.js`

Para ejecutarlo, desde la carpeta `api`, configura una contraseña para las cuentas DEMO:

```powershell
$claveDemo = Read-Host "Contraseña DEMO" -AsSecureString

$env:MINIAULA_SEED_PASSWORD = [System.Net.NetworkCredential]::new('', $claveDemo).Password
```

Después ejecuta:

```powershell
node .\src\seeders\demo-estadisticas.js
```

Finalmente, elimina la contraseña temporal:

```powershell
Remove-Item Env:\MINIAULA_SEED_PASSWORD -ErrorAction SilentlyContinue
```

El seeder debe ejecutarse después de aplicar las migraciones. Está diseñado para conservar los registros existentes.

## Pruebas de Postman

La colección de Postman se encuentra en la carpeta:

`postman/`

Para ejecutar las pruebas:

1. Abrir Postman.
2. Seleccionar **Import**.
3. Importar el archivo JSON de la colección MiniAula API.
4. Configurar la URL base: `http://localhost:3000/api`.
5. Iniciar sesión para obtener el token JWT.
6. Ejecutar las pruebas de cursos, lecciones, cuestionarios, inscripciones, progreso y estadísticas.

## Base de datos

- **Motor:** MySQL 8.
- **Nombre de la base de datos:** `miniaula`.
- **Usuario:** `miniaula_app`.
- **Puerto desde Windows:** `3307`.
- **Puerto dentro de Docker:** `3306`.

La estructura de la base de datos se administra mediante migraciones de Sequelize.

Los datos de MySQL y los videos se conservan en volúmenes de Docker.

**Nota:** cambiar una contraseña en `.env` después de crear el volumen de MySQL no actualiza automáticamente la contraseña del usuario existente.

No utilizar `docker compose down -v` si se desea conservar la información.
:::