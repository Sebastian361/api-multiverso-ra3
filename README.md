# API del Multiverso - RA Unidad III

API REST en Node.js con autenticación OAuth 2.0, JWT, control de roles y una interfaz visual de centro de mando. Los datos se mantienen en memoria y se reinician al detener el servidor.

## Arquitectura

```text
server.js
public/
src/
  config/passport.js
  data/multiversoData.js
  middlewares/authMiddleware.js
  routes/authRoutes.js
  routes/multiversoRoutes.js
scripts/verify_security.js
postman/RA_UnidadIII_Multiverso.postman_collection.json
```

## Instalación

```powershell
npm install
copy .env.example .env
npm start
```

Abrir `http://localhost:3000`.

## Configuración OAuth

### GitHub
1. Crear una OAuth App en GitHub Developer Settings.
2. Configurar `Homepage URL`: `http://localhost:3000`.
3. Configurar `Authorization callback URL`: `http://localhost:3000/auth/github/callback`.
4. Copiar Client ID y Client Secret en `.env`.

### Google
1. Crear un proyecto en Google Cloud Console y configurar OAuth consent screen.
2. Crear credenciales OAuth de tipo Web application.
3. Agregar `http://localhost:3000/auth/google/callback` como Authorized redirect URI.
4. Copiar Client ID y Client Secret en `.env`.

Para otorgar director automáticamente por identidad, agregue `ADMIN_EMAILS=email1@example.com,email2@example.com` al `.env`. También puede solicitar un rol durante OAuth con `?rol=director`, o cambiarlo con `POST /api/auth/cambiar-rol`.

## Endpoints

| Método | Endpoint | Rol | Éxito | Errores principales |
|---|---|---|---:|---|
| GET | `/auth/github` | Público | 302 | 503 sin configuración |
| GET | `/auth/github/callback` | Público | 302/200 | 401 |
| GET | `/auth/google` | Público | 302 | 503 sin configuración |
| GET | `/auth/google/callback` | Público | 302/200 | 401 |
| POST | `/auth/cambiar-rol` | Cualquiera autenticado | 200 | 400, 401 |
| POST | `/api/auth/demo/token` | Público/demo | 200 | 400 |
| GET | `/api/auth/perfil` | Cualquiera autenticado | 200 | 401 |
| GET | `/api/version` | Público | 200 | — |
| GET | `/api/heroes` | Todos autenticados | 200 | 401 |
| GET | `/api/heroes/:id` | Todos autenticados | 200 | 401, 404 |
| POST | `/api/heroes` | Director/comandante | 201 | 400, 401, 403 |
| PUT | `/api/heroes/:id` | Director/comandante | 200 | 400, 401, 403, 404 |
| PATCH | `/api/heroes/:id` | Director/comandante | 200 | 400, 401, 403, 404 |
| GET | `/api/misiones` | Todos autenticados | 200 | 401 |
| GET | `/api/misiones/:id` | Todos autenticados | 200 | 401, 404 |
| POST | `/api/misiones` | Director/comandante | 201 | 400, 401, 403 |
| PUT | `/api/misiones/:id` | Director/comandante | 200 | 400, 401, 403, 404 |
| PATCH | `/api/misiones/:id/asignar` | Director/comandante | 200 | 400, 401, 403, 404 |
| GET | `/api/artefactos` | Todos autenticados | 200 | 401 |
| GET | `/api/artefactos/:id` | Todos autenticados | 200 | 401, 404 |
| POST | `/api/artefactos` | Director/comandante | 201 | 400, 401, 403 |
| PATCH | `/api/artefactos/:id` | Director/comandante | 200 | 400, 401, 403, 404 |
| POST | `/api/despliegues` | Director/comandante | 201 | 400, 401, 403, 404 |

Todas las rutas protegidas requieren `Authorization: Bearer <JWT>`.

## Prueba de los 5 escenarios

```powershell
npm test
```

El script levanta temporalmente el servidor y verifica:

1. Consulta sin token -> `401`.
2. JWT alterado -> `401`.
3. Identidad de demostración y emisión de JWT -> `200`.
4. Rol agente intentando desplegar -> `403`.
5. Rol director creando un despliegue -> `201`.

La colección Postman está en `postman/RA_UnidadIII_Multiverso.postman_collection.json`. Importe el archivo, configure `baseUrl` si fuese necesario y ejecute los cinco escenarios en orden.

## Despliegue con Docker

Requiere Docker Desktop instalado y en ejecución. La imagen se construye desde `node:20-alpine`, instala solo dependencias de producción y excluye `.env`, `.env.example`, Git, documentación y dependencias locales del contexto Docker. Inyecte configuración únicamente al ejecutar el contenedor:

```powershell
docker build -t api-multiverso-ra3:v1.1 -t api-multiverso-ra3:latest .
docker run -d --name multiverso-api --env-file .env -p 3000:3000 api-multiverso-ra3:v1.1
docker ps
docker logs multiverso-api
npm run test:docker
```

Para reemplazar un contenedor existente, elimínelo primero con `docker rm -f multiverso-api`. El servicio escucha en el puerto `3000`. El script `test:docker` verifica el servicio HTTP en `http://localhost:3000`; para otra dirección, use `TEST_BASE_URL`.

## Liberación del software y políticas aplicables

### Pruebas ejecutadas

La suite automatizada `scripts/test_docker_suite.js` ejecuta pruebas funcionales y de integración sobre HTTP: respuestas `200` (lecturas válidas y estado), `201` (despliegue válido), `400` (despliegue incompleto), `401` (sin token o JWT alterado), `403` (rol agente sin permiso) y `404` (héroe inexistente). También verifica la emisión de la nueva versión del servicio.

Como regresión y prueba de carga básica, ejecuta 40 solicitudes concurrentes mezclando lecturas autenticadas y solicitudes que deben ser rechazadas (`401`/`400`), mide duración total y latencias promedio/máxima y falla ante cualquier respuesta inesperada o `5xx`.

```powershell
npm run test:docker
```

La suite se ejecuta contra `http://localhost:3000`; para considerarla una prueba sobre contenedor, el servicio en ese puerto debe ser el contenedor iniciado con Docker. En el entorno de desarrollo donde se preparó esta entrega no estaba disponible el CLI/daemon Docker, por lo que las pruebas HTTP se validaron contra el servidor Node local: la construcción y ejecución de las imágenes queda pendiente de un equipo con Docker Desktop operativo.

### Cambio controlado y versiones

La liberación inicial se etiqueta `v1.0`. El cambio controlado añade `GET /api/version`, un endpoint público que devuelve el servicio, la versión `1.1.0`, el entorno `docker` y el estado operativo. Tras incorporarlo, reconstruya y etiquete la imagen como `v1.1` además de actualizar `latest`; la suite valida la versión y vuelve a comprobar los endpoints previos para detectar regresiones.

Para reproducir el orden de liberación, construya `v1.0` desde la revisión `11dc411` (previa a `/api/version`), levántela, integre el cambio de la revisión `a63c4ee` y reconstruya como `v1.1`:

```powershell
docker build -t api-multiverso-ra3:v1.0 -t api-multiverso-ra3:latest .
docker rm -f multiverso-api
docker run -d --name multiverso-api --env-file .env -p 3000:3000 api-multiverso-ra3:v1.0
# Integrar el cambio controlado de /api/version antes de reconstruir la imagen v1.1.
docker build -t api-multiverso-ra3:v1.1 -t api-multiverso-ra3:latest .
docker rm -f multiverso-api
docker run -d --name multiverso-api --env-file .env -p 3000:3000 api-multiverso-ra3:v1.1
npm run test:docker
docker ps
docker logs multiverso-api
```

### Políticas de seguridad y control de cambios

- `.env` y `.env.*` están excluidos de Git y del contexto de construcción mediante `.gitignore` y `.dockerignore`; los secretos se inyectan al iniciar el contenedor con `--env-file .env`.
- `.env.example` es una plantilla con valores de reemplazo, no credenciales reales. Genere una clave JWT privada y credenciales OAuth propias para cada entorno.
- El historial Git separa cambios de contenerización, suite/cambio controlado y documentación; las imágenes se etiquetan explícitamente `v1.0`, `v1.1` y `latest`.
- Las acciones de escritura de la API aplican RBAC: JWT autentica y los roles `director`/`comandante` autorizan operaciones.

### Herramientas y publicación en el entorno

Se utilizan Node.js/Express para la API; Passport y JWT para autenticación y autorización; Postman para comprobaciones manuales; un script de pruebas HTTP en Node.js para automatización e integración; Git/GitHub para historial y publicación. Docker Desktop es el requisito para construir y ejecutar las imágenes, pero no estuvo disponible en el entorno de esta ejecución. Una vez iniciado con Docker, el contenedor `multiverso-api` publica el servicio en `http://localhost:3000`.

## GitHub

```powershell
git add .
git status
git push origin main
```
