# Acceso con Google y Apple — qué hay que configurar fuera del código

El código de esta rama ya está: botones en la pantalla de acceso, `src/oauth.js`
en el frontend y la acción `oauth` en `netlify/functions/airtable.mts`, que
verifica el id_token en el servidor (Google JWKS / Apple JWKS, firma RS256,
`iss`, `aud` y caducidad) y después vincula o crea la cuenta con la sesión
firmada de siempre. **Sin esta configuración, los botones no se muestran**
(el frontend los oculta si falta el client ID) y el login actual sigue igual.

No hay ningún client ID ni secreto en el repositorio: poned los valores solo
en Netlify (variables de entorno), nunca en el código ni en un commit.

## 1. Google — Google Cloud Console

1. En https://console.cloud.google.com/ crea o elige el proyecto de EBLDigital.
2. **APIs y servicios → Credenciales → Crear credenciales → ID de cliente de OAuth**.
   - Tipo de aplicación: **Aplicación web**.
   - Nombre: `COACHBASE AI web` (o el que queráis).
   - **Orígenes autorizados de JavaScript**: `https://coachbase-ai.netlify.app`
     (y, para probar en local, `http://localhost:5173`).
   - **URI de redireccionamiento autorizados**: no hace falta para el flujo de
     id_token que usa la app (Google Identity Services), pero si Google lo pide
     al crear el cliente, poned la misma URL base.
   - Apuntad el **ID de cliente** (termina en `.apps.googleusercontent.com`).
     Es público, no es un secreto.
3. En Netlify → coachbase-ai → Environment variables:
   - `VITE_GOOGLE_CLIENT_ID` = el ID de cliente de Google.
4. No hace falta ningún secreto de Google en el servidor: la verificación se
   hace con las claves públicas de Google (`https://www.googleapis.com/oauth2/v3/certs`).

## 2. Apple — Apple Developer

Necesitáis una cuenta de pago del Apple Developer Program.

1. **Certificates, Identifiers & Profiles → Identifiers → + → App IDs**:
   crea el App ID de la app si no existe (p. ej. `com.ebldigital.coachbaseai`).
2. **Identifiers → + → Services IDs** (esto es lo que usa Sign in with Apple web):
   - Descripción: `COACHBASE AI web`.
   - Identificador (esto será el `APPLE_CLIENT_ID`, p. ej. `com.ebldigital.coachbaseai.web`).
   - Marca **Sign In with Apple** → Configure:
     - **Primary App ID**: el App ID del paso 1.
     - **Website URLs → Domains and Subdomains**: `coachbase-ai.netlify.app`
     - **Return URLs**: `https://coachbase-ai.netlify.app`
       (tiene que coincidir exactamente con `VITE_APPLE_REDIRECT_URI`).
   - Guardad. No hace falta generar ninguna clave (`.p8`) para verificar el
     id_token: la verificación usa las claves públicas de Apple
     (`https://appleid.apple.com/auth/keys`).
3. En Netlify → coachbase-ai → Environment variables:
   - `VITE_APPLE_CLIENT_ID` = el Service ID (p. ej. `com.ebldigital.coachbaseai.web`).
   - `VITE_APPLE_REDIRECT_URI` = `https://coachbase-ai.netlify.app` (opcional;
     si no se pone, la app usa el origen actual).
4. **Ojo con el correo oculto de Apple**: si la persona elige "Ocultar mi
   correo", Apple devuelve una dirección `@privaterelay.appleid.com`. Esa es
   la que queda como correo de la cuenta en COACHBASE (los correos de la app
   le llegan igual, reenviados por Apple). No se puede recuperar su correo real.

## 3. Netlify — variables (resumen)

| Variable | Valor | Secreta |
|---|---|---|
| `VITE_GOOGLE_CLIENT_ID` | ID de cliente OAuth de Google | No (pública) |
| `VITE_APPLE_CLIENT_ID` | Service ID de Apple | No (pública) |
| `VITE_APPLE_REDIRECT_URI` | `https://coachbase-ai.netlify.app` | No |
| `GOOGLE_CLIENT_ID` | El mismo ID de cliente de Google (el servidor comprueba que el token va dirigido a él) | No |
| `APPLE_CLIENT_ID` | El mismo Service ID de Apple | No |

Las `VITE_*` se incrustan en el build: **después de ponerlas hay que
redesplegar** (`netlify deploy --build --prod`). Las de servidor (`GOOGLE_CLIENT_ID`,
`APPLE_CLIENT_ID`) también se leen en cada llamada, pero lo seguro es
redesplegar igual.

En Supabase **no hay nada que configurar**: no se usa Supabase Auth. Las
cuentas OAuth viven en la misma tabla de Usuarios de Supabase que las de
contraseña, con su rol, estado y plan de siempre.

## 4. Cómo funciona (para quien lo revise)

- **Cuenta que ya existe** (mismo correo, verificado por Google/Apple): entra
  con su rol, equipo, club y estado de siempre. Si está pendiente de
  aprobación o suspendida, se le aplica lo mismo que con contraseña.
- **Cuenta nueva**: se crea en plan **Gratis**, rol Entrenador principal,
  estado Activo, como el registro gratis actual, sin pedir contraseña. Se le
  guarda una contraseña aleatoria que nadie conoce (hash PBKDF2): así, si un
  día quiere entrar con contraseña, puede ponérsela con "He olvidado mi
  contraseña". No se puede entrar con Google/Apple a una cuenta Master salvo
  con el correo de EBLDigital, igual que con contraseña.
- **Sesión**: la misma firmada HMAC de siempre (`x-cb-token`, 365 días).
  Nada cambia en roles, aprobación de registro oficial, Stripe ni en el demo.

## 5. Cómo probarlo

1. Poner las variables de Netlify y redesplegar esta rama en un Deploy Preview
   (o en producción tras el merge).
2. Abrir la pantalla de acceso: tienen que verse **Continuar con Google** y
   **Continuar con Apple** debajo del formulario (si falta un client ID, ese
   botón no sale; eso es lo esperado, no un fallo).
3. **Google**: pulsar, elegir una cuenta de Google cuyo correo YA exista en
   COACHBASE → entra con su rol y equipo. Después, con una cuenta de Google
   nueva → se crea una cuenta gratis y entra directa.
4. **Apple**: igual, con una cuenta de Apple. Probar también con "Ocultar mi
   correo" para ver que la cuenta se crea con la dirección `@privaterelay.appleid.com`.
5. **Negativos**: con el token caducado o manipulado el servidor responde
   `token_invalido` y no entra nadie; sin variables en Netlify los botones no
   aparecen y el login con contraseña sigue funcionando.
6. **Pruebas automáticas**: `pruebas/pruebas37.mjs` (cliente sin configurar)
   y `pruebas/pruebas38.mjs` (servidor): genera su propia pareja de claves,
   la publica como si fuera la JWKS de Google/Apple y firma tokens con ella.
   Comprueba que entran los buenos (cuenta existente, cuenta nueva, Apple con
   correo oculto, invitación sin reclamar, cambio de clave de Google) y que no
   entran los malos (otro `aud`, caducado, otro emisor, correo sin verificar,
   otra clave, token manipulado, `alg: none`, cuenta suspendida). El flujo
   completo con la ventana de Google solo se puede probar con el client ID real.

## 7. Revisión (8 dic 2026)

- La primera versión no compilaba (`name` declarado dos veces en `doOAuth`):
  Netlify no habría podido publicar. Arreglado.
- Google: ya no es un botón propio que llama a `google.accounts.id.prompt()`
  (One Tap). Si la persona cerraba ese aviso, Google deja de enseñarlo un
  tiempo y el botón se quedaba sin hacer nada. Ahora se pinta el **botón
  oficial** de Google (`renderButton`), que además cumple sus normas de marca.
- La caché de claves de Google/Apple se renueva si llega un token con una
  clave que aún no conoce (Google las cambia cada pocos días).
- Cuenta nueva con Supabase: la respuesta salía sin nombre, rol ni estado
  (la app la dejaba «pendiente» y con plan de club). Arreglado.
- Una ficha creada por el club y sin reclamar se reclama al entrar con
  Google/Apple (queda Activa), igual que con el registro por invitación.
- Una ficha existente sin plan entra como «Oficial», igual que con contraseña.
- Apple: también se exige el correo verificado. Textos en los 5 idiomas.

## 6. Coste

Ninguno: Google Identity Services y Sign in with Apple son gratuitos, y la
verificación en Netlify son dos llamadas a las JWKS públicas por arranque
(con caché en memoria de la función).
