# MiniAula Primaria

**Video de demostración:**  https://drive.google.com/drive/folders/1SEj-SLO3CFyOdVDbQgDisqVWoogwJ36e?usp=sharing

Proyecto final de Ingeniería Web II — Gestión 2026-2.

## Integrantes

- Andrea Sanchez Rivero
- Ana Cristina Vaca

## Descripción

MiniAula Primaria es una plataforma educativa donde los instructores crean cursos, lecciones y cuestionarios. Los estudiantes pueden inscribirse, ver el temario, reproducir videos, resolver evaluaciones, consultar calificaciones y seguir su progreso.

## Tecnologías utilizadas

- **Frontend:** React, Vite y Bootstrap 5.
- **Backend:** Node.js y Express.
- **Base de datos:** MySQL y Sequelize.
- **Autenticación:** JWT.
- **Pruebas de API:** Postman.
- **Contenedores:** Docker y Docker Compose.
- **Gestión de dependencias:** pnpm.

Bootstrap se usa únicamente para estructura, espaciado y formularios. El diseño lila, blanco y pastel se mantiene con los estilos propios de cada página.

## Estructura del proyecto

```text
MiniAula/
├── api/
│   ├── migrations/
│   └── src/
│       └── seeders/
├── web/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── pages/
│       └── services/
├── postman/
├── docker-compose.yml
├── .env.example
└── README.md
```

## Requisitos

Para ejecutar todo con Docker:

- Docker Desktop instalado e iniciado.

Para ejecutar frontend y backend desde VS Code:

- Node.js 22 o superior.
- pnpm 11.
- Docker Desktop para MySQL.

## Configuración de variables de entorno

Los archivos `.env` contienen credenciales privadas y no deben subirse a GitHub.

### Configuración para Docker

Desde la raíz del proyecto:

```powershell
Copy-Item -LiteralPath .env.example -Destination .env
```

Edita `.env` y reemplaza las contraseñas y el secreto JWT por valores propios. Las variables principales son:

```dotenv
DB_NAME=miniaula
DB_USER=miniaula_app
DB_PASSWORD=cambiar-password-app
MYSQL_ROOT_PASSWORD=cambiar-password-root
JWT_SECRET=cambiar-secreto-jwt-largo-y-aleatorio
JWT_EXPIRES_IN=2h
PORT=3000
WEB_PORT=8080
NODE_ENV=production
TRUST_PROXY=1
VITE_API_URL=/api
WEB_ORIGIN=http://localhost:8080
VIDEO_UPLOAD_DIR=uploads/videos
VIDEO_MAX_SIZE_MB=100
```

### Configuración para desarrollo local

Desde la raíz del proyecto:

```powershell
Copy-Item -LiteralPath api\.env.example -Destination api\.env
```

Configura `api/.env` usando `DB_HOST=127.0.0.1` y `DB_PORT=3307`. `DB_PASSWORD` debe coincidir con el valor definido en el `.env` principal. Dentro de Docker, MySQL usa el puerto `3306`.

## Ejecutar el proyecto con Docker

Desde la raíz del proyecto:

```powershell
docker compose up --build -d
```

Verificar contenedores:

```powershell
docker compose ps
```

La aplicación queda disponible en:

- **Frontend:** http://localhost:8080
- **Backend:** http://localhost:3000/api/health

Las migraciones pendientes se ejecutan automáticamente al iniciar la API en Docker. MySQL y los videos se conservan en volúmenes.

Para detener los contenedores sin borrar datos:

```powershell
docker compose down
```

No usar `docker compose down -v` si se desea conservar la información.

## Ejecutar el proyecto en desarrollo

### 1. Iniciar MySQL

Desde la raíz del proyecto:

```powershell
docker compose up -d db
```

### 2. Instalar dependencias

```powershell
corepack enable
corepack prepare pnpm@11.17.0 --activate
pnpm install
```

Instalar dependencias del frontend:

```powershell
cd web
pnpm install
```

Instalar dependencias del backend:

```powershell
cd ..\api
pnpm install
```

### 3. Aplicar migraciones

Desde la carpeta `api`:

```powershell
pnpm db:migrate
```

Para consultar el estado:

```powershell
pnpm db:migrate:status
```

### 4. Iniciar el backend

Desde la carpeta `api`:

```powershell
pnpm start
```

También está disponible `pnpm dev` para reinicio automático. La API queda en http://localhost:3000/api/health.

### 5. Iniciar el frontend

En otra terminal, desde la carpeta `web`:

```powershell
pnpm dev
```

El frontend queda en http://localhost:5173.

## Datos iniciales de prueba

El seeder de demostración crea instructores, estudiantes, cursos, lecciones, cuestionarios, inscripciones, progresos, calificaciones e intentos.

Archivo:

```text
api/src/seeders/demo-estadisticas.js
```

Debe ejecutarse después de las migraciones. Desde la carpeta `api`:

```powershell
$claveDemo = Read-Host "Contraseña DEMO" -AsSecureString
$env:MINIAULA_SEED_PASSWORD = [System.Net.NetworkCredential]::new('', $claveDemo).Password
node .\src\seeders\demo-estadisticas.js
Remove-Item Env:\MINIAULA_SEED_PASSWORD -ErrorAction SilentlyContinue
```

El seeder está diseñado para conservar los registros existentes.

## Pruebas de Postman

Colección:

```text
postman/MiniAula API.postman_collection.json
```

La colección conserva las carpetas y solicitudes de la API. Antes de usarla, configura las variables de la colección:

- `baseUrl`: `http://localhost:3000`
- `webOrigin`: `http://127.0.0.1:5173`
- `tokenEstudiante` y `tokenInstructor`: tokens JWT obtenidos al iniciar sesión.
- `emailEstudiante`, `passwordEstudiante`, `emailInstructor` y `passwordInstructor`: credenciales de prueba.
- `cursoId`, `leccionId` y `preguntaId`: identificadores a probar.

La colección no incluye tokens, contraseñas reales ni rutas privadas.

## Notas

- La base de datos es MySQL 8, con nombre `miniaula` y usuario `miniaula_app`.
- Desde Windows, MySQL expone el puerto `3307`; dentro de Docker usa `3306`.
- Si cambia una contraseña después de crear el volumen de MySQL, el usuario existente no se actualiza automáticamente.
- Los videos se almacenan en `uploads/videos` y se conservan en el volumen `video_data`.
- Cambiar una contraseña en `.env` después de crear el volumen de MySQL no actualiza automáticamente la contraseña del usuario existente.
