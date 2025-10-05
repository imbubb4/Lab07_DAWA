# express-mongo-auth

Aplicación ejemplo de autenticación con Express + MongoDB + JWT

Este repositorio implementa un backend con autenticación mediante JWT, páginas EJS y un cliente ligero en `public/auth.js`. Incluye roles (user/admin), registro, login y vistas para perfil, dashboard y administración.

## Contenido rápido
- Registro (signUp) y login (signIn) con encriptación de contraseñas (bcrypt).
- Emisión de JWT con roles dentro del payload.
- Middlewares de `authenticate` y `authorize` para proteger rutas.
- Plantillas EJS para `signIn`, `signUp`, `profile`, `dashboard` (user/admin), `403` y `404`.
- Cliente simple en `src/public/auth.js` que gestiona token en `sessionStorage`.

## Requisitos
- Node.js 16+ (o compatible con ES Modules)
- MongoDB en ejecución (local o URI remota)

## Variables de entorno
Crear un archivo `.env` en la raíz (no se debe commitear). Variables necesarias:

```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/auth_db
JWT_SECRET=<una-clave-secreta-larga>
JWT_EXPIRES_IN=1h
BCRYPT_SALT_ROUNDS=10
```

Buenas prácticas:
- Usa un `JWT_SECRET` robusto (suficientemente largo y aleatorio).
- No compartir `.env` en control de versiones.

## Instalación
Desde la raíz del proyecto:

```powershell
npm install
```

## Ejecución
Modo producción:

```powershell
npm run start
```

Modo desarrollo (con nodemon):

```powershell
npm run dev
```

El servidor escuchará en `http://localhost:3000` (o el puerto definido en `PORT`).

## Estructura del proyecto (relevante)
- `src/server.js` — arranque, conexión a Mongo y rutas.
- `src/controllers/` — lógica de controladores (AuthController, UserController).
- `src/services/` — lógica de negocio (AuthService, UserService si aplica).
- `src/repositories/` — capa de acceso a Mongo (UserRepository, RoleRepository).
- `src/middlewares/` — `authenticate.js`, `authorize.js`.
- `src/models/` — esquemas Mongoose (User, Role).
- `src/views/` — plantillas EJS.
- `src/public/auth.js` — cliente del navegador que consume las APIs.
- `src/utils/seedRoles.js` — seed inicial de roles (`user`, `admin`).

## Endpoints principales
- POST `/api/auth/signUp` — registrar usuario.
  - Body JSON (ejemplo mínimo):
    ```json
    {
      "name":"Adrian",
      "lastName":"Ramos",
      "phoneNumber":"987654321",
      "birthdate":"1998-05-10",
      "email":"adrianramos@example.com",
      "password":"Admin123*",
      "url_profile":"https://...",
      "address":"Lima, Perú",
      "role":"admin"
    }
    ```
  - Respuestas: 201 creado / 400 error de validación

- POST `/api/auth/signIn` — iniciar sesión.
  - Body: `{ "email": "...", "password": "..." }`
  - Respuesta: `{ "token": "..." }` (JWT, guardado por el cliente en sessionStorage)

- GET `/api/users/me` — obtener datos del usuario autenticado.
  - Header: `Authorization: Bearer <token>`
  - Respuesta: JSON con campos: `id, email, name, lastName, phoneNumber, birthdate, url_profile, address, roles`

- GET `/api/users` — listado de usuarios (solo admin)
  - Protegida por `authenticate` + `authorize(['admin'])`.

- Páginas EJS disponibles (para UI):
  - `/signIn`, `/signUp`, `/profile`, `/dashboard`, `/admin`, `/403`, `/404`.

## Cliente (navegador)
- `src/public/auth.js` contiene helpers para:
  - Hacer POST a signIn/signUp.
  - Guardar token en `sessionStorage`.
  - Rellenar la vista de perfil y dashboard.
- El header muestra enlaces condicionales (Admin) según roles contenidos en el token.

## Validaciones
- La fortaleza de contraseña se valida en `AuthService.signUp` con la expresión regular:
  - Mínimo 8 caracteres, 1 mayúscula, 1 dígito y 1 carácter especial (`#$%&*@`).
- El esquema de usuario almacena el hash de la contraseña.

## Seguridad y buenas prácticas destacadas
- Nunca guardar passwords en texto plano. Aquí se usa `bcrypt` para hashear con `BCRYPT_SALT_ROUNDS`.
- Validar el JWT en cada petición protegida con `authenticate` y verificar roles con `authorize`.
- Validar inputs en el backend además de en el frontend (el frontend da buena UX, el backend es la fuente de la verdad).
- No exponer errores sensibles en producción. En desarrollo sí se pueden loguear para depuración.

## Problemas comunes y solución rápida
- 500 al hacer `signIn`:
  - Revisar que `JWT_SECRET` esté presente en `.env` y que el servidor se inicie desde la carpeta correcta.
  - El proyecto ahora registra errores inesperados en consola desde `AuthService.signIn`.

- `/api/users/me` devuelve 500 con `Cannot read properties of undefined (reading 'id')`:
  - Indica que `authenticate` no pobló `req.user`. Asegúrate de que el token sea válido y que `JWT_SECRET` sea el correcto. El middleware ahora carga `req.user` desde la DB.

- Campos del perfil vacíos:
  - Comprueba que el documento del usuario en Mongo tenga los campos `phoneNumber`, `address`, `birthdate`, etc. La vista renderiza lo que devuelve el endpoint `GET /api/users/me`.

## Extensiones y mejoras sugeridas
- Añadir tests (mocha/jest + supertest) para endpoints críticos (auth, protected routes).
- Añadir validación más completa con `Joi` o `express-validator`.
- Implementar refresco de token (refresh tokens) para sesiones más seguras.
- Añadir subida/almacenamiento seguro de avatar (S3, Cloudinary, o servidor dedicado) y validación de tipos de archivo.

## Contacto y licencia
- Proyecto educativo / demo. Adapta y mejora según tus necesidades.

---

Si quieres, puedo:
- Añadir instrucciones para tests automatizados.
- Añadir scripts `npm` para seed, reset de DB o pruebas.
- Agregar una sección de despliegue (Docker, Heroku, etc.).

¡Dime qué prefieres y lo genero! 
