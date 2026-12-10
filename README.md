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

## GitHub

```powershell
git init
git add .
git status
git commit -m "feat: proyecto completo API del Multiverso"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
git push -u origin main
```
