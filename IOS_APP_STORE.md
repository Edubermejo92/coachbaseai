# CoachBase AI en la App Store — guía completa

Rama: `claude/app-ios` (sale de `feature/oauth-google-apple`). Producción no se ha tocado.
Bundle ID: **`com.ebldigital.coachbaseai`** · Nombre: **CoachBase AI** · iPhone (no iPad) · iOS 16 o superior.

---

## 1. La vía elegida: Capacitor (no una app nativa en Swift)

| | Capacitor (elegida) | App nativa (SwiftUI) |
|---|---|---|
| Código | La misma app React de la web, empaquetada **dentro** de la app (no carga la web de Netlify) | Reescribir ~30.000 líneas de pantallas |
| Tiempo | Días | Meses |
| Funciones nativas | Plugins: Iniciar sesión con Apple y Google nativos, hoja de compartir, archivos, pantalla de inicio, barra de estado | Todas |
| Mantenimiento | Un cambio en la web llega a la app con `npm run ios:sync` y una versión nueva | Dos apps que mantener |
| Riesgo de rechazo «es solo una web» (4.2) | Bajo si la app aporta funciones nativas y funciona bien (ver §6) | Ninguno |
| Pizarra 3D, vídeos, Word… | Funcionan igual que en la web (WebKit) | Habría que rehacerlos |

**Por qué Capacitor:** CoachBase AI ya es una app completa (plantilla, convocatorias, pizarra 2D/3D,
modo partido, entrenamientos, estadísticas…). Rehacerla en Swift no aporta nada al entrenador y
retrasaría meses la publicación. Lo que Apple rechaza (guía 4.2) son las apps que son una web
metida en un marco; aquí la web va dentro de la app, funciona sin la web abierta, y usa piezas
nativas del iPhone (inicio de sesión con Apple, hoja de compartir, Archivos, cámara y fotos).
Si algún día se quiere ir más allá (avisos push nativos, widgets), se añade sobre esto.

---

## 2. Qué se ha cambiado en el código

**Proyecto iOS (`ios/`, Capacitor 9 con Swift Package Manager, sin CocoaPods)**
- `capacitor.config.json`: Bundle ID, nombre, `webDir: dist` (la web va **dentro** de la app).
- `Info.plist`: español como idioma base (más en, fr, de, pt); arm64; permisos con su explicación
  (cámara, fotos, guardar en fotos); `ITSAppUsesNonExemptEncryption = NO` (solo HTTPS); categoría
  Deportes; dirección de vuelta para Google (`$(GOOGLE_REVERSED_CLIENT_ID)`).
- `App.entitlements`: capacidad **Iniciar sesión con Apple**.
- `PrivacyInfo.xcprivacy`: manifiesto de privacidad (sin seguimiento; datos que se guardan: nombre,
  correo, ID de usuario, fotos, salud —lesiones— y contenido del equipo).
- Solo iPhone (`TARGETED_DEVICE_FAMILY = 1`): con iPad, Apple exige capturas de iPad y revisa la
  app en iPad. Se puede añadir más adelante.
- Icono 1024×1024 y pantalla de inicio generados con el logo actual (`recursos-ios/icono-1024.png`).

**La web dentro de la app (`src/plataforma.js`, se activa solo dentro de la app)**
- Las llamadas al servidor van a `https://coachbase-ai.netlify.app` (dentro de la app la página
  vive en `capacitor://localhost`).
- Las descargas (vídeos, Word, CSV, imágenes de la pizarra) abren la **hoja de compartir de iOS**
  (Guardar en Archivos, Guardar vídeo, WhatsApp…): un `<a download>` en una app no hace nada.
- Los enlaces que se comparten (retransmisión en directo, ficha para el rival) usan la web
  pública; `/privacidad`, `/eliminar-cuenta`, `/vivo` se abren en Safari.
- Sin service worker, sin anuncios (AdSense), sin Superwall y sin aviso de «versión nueva» en la app.

**Reglas de Apple**
- **Pagos (3.1.1):** en iOS no se vende nada: sin pestaña Premium, sin precios, sin «Hazte PRO»,
  sin planes de pago en el registro (fundar un club, que lleva plan, se hace en la web) y sin la
  prueba de 30 días con tarjeta. El aviso de una función PRO dice «No incluido en tu plan» sin
  botón de compra. Quien ya es PRO (por su club o por la web) lo sigue siendo al entrar. Ver §5.
- **Iniciar sesión con Apple (4.8):** nativo en iOS y siempre presente. «Continuar con Google» en
  iOS solo aparece si se configura su ID de cliente de iOS, y entonces Apple va primero. Botón de
  Apple negro con su logo, como piden sus normas.
- **Eliminar la cuenta (5.1.1(v)):** Mi cuenta → **Eliminar mi cuenta**, para todos los roles
  (también familia y jugador). Borra la ficha de usuario, cancela la renovación de sus
  suscripciones de Stripe, revoca los tokens de Apple si entró con Apple y anula su sesión en todos
  los dispositivos al momento. Los datos del equipo son del club y se quedan en el club.
- **Privacidad (5.1.1):** enlace a la política desde Mi cuenta y desde el acceso. Política
  actualizada: datos de salud, acceso con Google/Apple, app de iPhone, cómo eliminar la cuenta.

**Servidor (Netlify)**
- CORS solo para los orígenes de las apps (`capacitor://localhost`…); la web no cambia.
- Tokens de la app: Apple con destinatario = Bundle ID; Google con su ID de cliente de iOS.
- Acción `borrarCuenta` y lista de cuentas borradas (Netlify Blobs) para anular sus sesiones.

**Pruebas:** `pruebas39.mjs` (servidor: borrado, sesión anulada, CORS, tokens nativos, revocación de
Apple con firma ES256 comprobada) y `pruebas40.mjs` (plataforma, regla 4.8, proyecto de Xcode).
Simulación en navegador de la app de iPhone: llamadas a la web pública, botón de Apple, registro
sin planes de pago, sin Premium, eliminar cuenta de principio a fin.

---

## 3. Lo que tienes que hacer tú — paso a paso

### 3.1 Cuenta de Apple Developer (99 € al año)
1. En https://developer.apple.com/programs/enroll/ inscríbete con tu Apple ID.
   - **Como organización (EBLDigital)** si tienes empresa: necesitas número **D-U-N-S** (gratis,
     tarda unos días) y en la App Store saldrá «EBLDigital» como vendedor. Recomendado.
   - Como particular: sale tu nombre como vendedor. Más rápido.
2. Paga la cuota y espera la confirmación (de horas a 2 días).

### 3.2 Identificador de la app y capacidad de Apple
1. https://developer.apple.com/account → **Certificates, Identifiers & Profiles → Identifiers → +**
   → **App IDs → App**.
2. Descripción `CoachBase AI`, **Bundle ID explícito `com.ebldigital.coachbaseai`**.
3. Marca **Sign In with Apple** (deja «Enable as a primary App ID»). Guarda.

### 3.3 Clave para revocar «Iniciar sesión con Apple» al borrar cuentas
1. **Keys → +**, nombre `CoachBase Sign in with Apple`, marca **Sign In with Apple** → Configure →
   App ID principal `com.ebldigital.coachbaseai` → Continue → Register.
2. **Descarga el archivo `.p8`** (solo se puede una vez) y apunta el **Key ID**. Tu **Team ID** está
   arriba a la derecha en la web de developer (10 caracteres).
3. En Netlify → coachbase-ai → Environment variables (marcadas como secretas):
   - `APPLE_TEAM_ID` = tu Team ID
   - `APPLE_KEY_ID` = el Key ID
   - `APPLE_PRIVATE_KEY` = el contenido entero del `.p8` (con las líneas `-----BEGIN…`).
   El `.p8` no va nunca al repositorio ni a un chat.

### 3.4 Google para la app de iPhone (opcional: si no lo haces, en el iPhone solo sale Apple)
1. Google Cloud Console → proyecto de CoachBase → **Credenciales → Crear credenciales → ID de
   cliente de OAuth → iOS**. Bundle ID `com.ebldigital.coachbaseai`. Apunta el **ID de cliente**
   y el **ID de cliente invertido** («iOS URL scheme», empieza por `com.googleusercontent.apps.`).
2. En Netlify: `GOOGLE_IOS_CLIENT_ID` = ese ID de cliente (y debe estar ya `GOOGLE_CLIENT_ID`, el de la web).
3. En tu Mac, en la carpeta del proyecto, crea `.env.local` (no se sube a GitHub) con:
   ```
   VITE_GOOGLE_CLIENT_ID=<ID de cliente WEB>
   VITE_GOOGLE_IOS_CLIENT_ID=<ID de cliente iOS>
   ```
4. En Xcode → target App → Build Settings → busca `GOOGLE_REVERSED_CLIENT_ID` y pon el ID invertido.

### 3.5 Preparar el Mac y abrir el proyecto
1. Mac con **Xcode 26** (o la última de la App Store) y **Node 24** (https://nodejs.org).
2. ```
   git clone https://github.com/Edubermejo92/coachbaseai.git
   cd coachbaseai
   git checkout claude/app-ios
   npm install
   npm run ios
   ```
   Eso compila la web, la copia a la app y abre Xcode. Cada vez que cambie la web: `npm run ios:sync`.
3. En Xcode: target **App → Signing & Capabilities → Team**: elige tu equipo. Deja «Automatically
   manage signing». Debe aparecer la capacidad **Sign in with Apple** (si no, «+ Capability»).
4. Revisa en **General**: Display Name «CoachBase AI», Version `1.0`, Build `1`.

### 3.6 Probar en tu iPhone antes de enviar
1. Conecta el iPhone por cable. En el iPhone: Ajustes → Privacidad y seguridad → **Modo de
   desarrollador** → activar (pide reiniciar).
2. En Xcode, arriba, elige tu iPhone como destino y pulsa ▶ (Run). La primera vez: en el iPhone,
   Ajustes → General → VPN y gestión de dispositivos → confía en tu certificado.
3. Prueba esta lista en el iPhone:
   - [ ] Entrar con correo y contraseña; con **Continuar con Apple** (y con Google si lo configuraste).
   - [ ] «Ver la demo sin registrarme».
   - [ ] Navegar por plantilla, convocatoria, alineación, pizarra 2D/3D, modo partido.
   - [ ] Hacer una foto de un jugador con la cámara y elegir otra de la galería.
   - [ ] Descargar un vídeo de la pizarra y un Word de entrenamiento → sale la hoja de compartir →
         «Guardar vídeo» / «Guardar en Archivos».
   - [ ] Compartir la alineación por WhatsApp.
   - [ ] Que **no** aparezca Premium, ni precios, ni «Hazte PRO».
   - [ ] Mi cuenta → Política de privacidad (abre Safari) y **Eliminar mi cuenta** (con una cuenta de prueba).
   - [ ] Girar el móvil en la pizarra; que nada quede tapado por la barra de abajo.
4. Para que lo prueben otros: sube una build a **TestFlight** (§3.8) y añade testers internos.

### 3.7 App Store Connect: crear la app
1. https://appstoreconnect.apple.com → **Apps → + → Nueva app**: plataforma iOS, nombre
   **CoachBase AI** (si está cogido: «CoachBase AI – Fútbol base»), idioma principal **Español
   (España)**, Bundle ID `com.ebldigital.coachbaseai`, SKU `coachbaseai-ios`, acceso completo.
2. **Precio y disponibilidad:** Gratis. Países: los que quieras (España como mínimo).
3. **Privacidad de la app → URL de la política:** `https://coachbase-ai.netlify.app/privacidad/`.
   **Prácticas de privacidad** (tienen que coincidir con `PrivacyInfo.xcprivacy`):
   - ¿Recoge datos? **Sí**. Ninguno se usa para **rastreo**.
   - Información de contacto → **Nombre** y **Correo electrónico**: vinculados a la identidad, uso
     «Funcionalidad de la app».
   - Identificadores → **ID de usuario**: vinculado, funcionalidad.
   - Salud y forma física → **Salud** (lesiones y molestias de jugadores): vinculado, funcionalidad.
   - Contenido del usuario → **Fotos o vídeos** y **Otro contenido del usuario**: vinculados, funcionalidad.
4. **Clasificación por edades:** rellena el cuestionario (sin violencia, sin contenido para
   adultos, sin compras, sin chat abierto) → debería salir **4+**.
5. **Categoría:** principal **Deportes**; secundaria **Productividad** (opcional).
6. **Información de la versión 1.0:**
   - Capturas de **iPhone 6,9"** (1320×2868, de 1 a 10). Hazlas en el simulador «iPhone 17 Pro Max»
     con ⌘S: inicio, alineación, pizarra 3D, convocatoria, modo partido.
   - Texto promocional, descripción, palabras clave (p. ej. `entrenador,fútbol base,alineación,pizarra,convocatoria,club,táctica`).
   - URL de soporte: `https://ebldigital.com.es` (o una página de contacto). URL de marketing: la web.
   - Copyright: `2026 EBLDigital`.
7. **Información para la revisión de la app** (importante):
   - **Cuenta de prueba:** crea una cuenta real de entrenador con equipo y datos (p. ej.
     `revision.apple@ebldigital.com.es`, contraseña fuerte) y ponla aquí. Que **no** sea tu cuenta.
   - **Notas** (en inglés, cópialas tal cual):
     > CoachBase AI is a free management app for grassroots football (soccer) coaches and clubs.
     > You can also tap “Ver la demo sin registrarme” on the first screen to explore a sample team without an account.
     > Sign in with Apple is offered on the sign-in screen. Account deletion: Mi cuenta (person icon, top right) → Eliminar mi cuenta.
     > The iOS app does not sell anything and contains no purchase links. Some advanced features are included in plans that clubs contract with us directly as organizations (Guideline 3.1.3(c)); users whose club has such a plan get them when they sign in. Individual users can use the app for free.
     > Team data (players, matches) is private to each club; only staff invited by the club and verified families can see it.
8. **Cumplimiento de exportación:** ya resuelto en el `Info.plist` (no pregunta).

### 3.8 Subir la build y enviar a revisión
1. En Xcode: destino **Any iOS Device (arm64)** → menú **Product → Archive**.
2. En el Organizer: **Distribute App → App Store Connect → Upload**. Espera el correo «build processed» (10–30 min).
3. En App Store Connect: **TestFlight** → pruébala tú (y testers internos).
4. En la versión 1.0 → **Build** → elige la subida → **Añadir para revisión** → **Enviar**.
5. La revisión suele tardar 1–2 días. Si la rechazan, el motivo llega en «Resolution Center»: pásamelo.

---

## 4. Lo que falta configurar (resumen)

| Qué | Dónde | Imprescindible |
|---|---|---|
| Cuenta Apple Developer (99 €/año) | developer.apple.com | Sí |
| App ID `com.ebldigital.coachbaseai` con Sign In with Apple | Identifiers | Sí |
| Clave `.p8` de Sign in with Apple → `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` | Keys + Netlify | Sí (Apple exige revocar al borrar cuentas) |
| Unir a producción las ramas `feature/oauth-google-apple` y `claude/app-ios` | GitHub / pedírmelo | Sí: el servidor de producción necesita `borrarCuenta`, CORS y los tokens nativos **antes** de publicar la app |
| Crear la app, privacidad, edades, capturas, cuenta de prueba | App Store Connect | Sí |
| Cliente OAuth de Google de tipo iOS + `GOOGLE_IOS_CLIENT_ID` + `.env.local` + `GOOGLE_REVERSED_CLIENT_ID` | Google Cloud, Netlify, Mac, Xcode | No (sin él, en el iPhone solo sale Apple) |
| Icono definitivo 1024×1024 hecho por diseño | `ios/App/App/Assets.xcassets/AppIcon.appiconset` | Recomendado (el actual se ha ampliado de 512) |

---

## 5. Pagos: lo que se ha decidido y el riesgo que queda

Apple no permite vender suscripciones digitales dentro de una app de iPhone si no es con sus
compras (StoreKit, se queda un 15–30 %), ni poner botones o enlaces que lleven a pagar en la web
(guía 3.1.1). Lo hecho: **la app de iPhone no vende nada ni enlaza a ninguna compra**.

- **Planes de club** (Club S/M/L): se contratan con EBLDigital como organización. La guía 3.1.3(c)
  («Enterprise Services») permite que la app dé acceso a lo que una organización ha contratado
  fuera. Es el caso más claro.
- **PRO individual de entrenador** (mensual/temporada): es una venta a un particular. Quien lo
  pagó en la web lo tiene también en el iPhone. Apple puede pedir, por la guía 3.1.3(b), que
  también se pueda comprar **dentro** de la app. Si lo piden en la revisión, la solución es añadir
  la compra con StoreKit (p. ej. con RevenueCat) para ese plan individual: es una fase 2 y lo
  preparo cuando quieras. Mientras tanto la app es plenamente útil en el plan gratuito.
- Nada de lo anterior cambia la web: allí siguen Premium, Stripe y Superwall.

---

## 6. Rechazos típicos de Apple y cómo están cubiertos

| Guía | Motivo típico | Estado |
|---|---|---|
| 4.2 | «Es solo una web» | La web va dentro de la app (no carga Netlify), inicio de sesión nativo, hoja de compartir, Archivos, cámara/fotos. App con funciones propias amplias. |
| 4.8 | Hay Google y no Apple | Apple siempre en iOS; Google solo si está configurado. |
| 5.1.1(v) | No se puede borrar la cuenta en la app | Mi cuenta → Eliminar mi cuenta, todos los roles, con revocación de Apple. |
| 5.1.1 | Permisos sin explicar / política incompleta | Textos de cámara y fotos; política actualizada y enlazada en la app. |
| 3.1.1 | Pago fuera de Apple | Nada de compras ni enlaces a pagos en iOS (ver §5). |
| 2.1 | Revisor no puede entrar o algo no funciona | Cuenta de prueba + «Ver la demo» + notas en inglés. Probar la lista de §3.6. |
| 2.3 | Capturas o metadatos que no son la app | Capturas reales de la app de iPhone; sin precios en capturas ni en la descripción. |
| 5.1.2 | Datos sin declarar | `PrivacyInfo.xcprivacy` + prácticas de privacidad de §3.7 (iguales). |
| 1.2 | Contenido de usuarios sin moderar | El contenido es privado de cada club (staff invitado y familias verificadas). Explicado en las notas. |
| 2.5.1 / descargas | Botones que no hacen nada en la app | Las descargas usan la hoja de compartir de iOS. |

---

## 7. Fase 2 (opcional, cuando la app ya esté publicada)
- **Avisos push nativos** (APNs): los avisos de la web no funcionan dentro de una app de iPhone.
  Necesita la clave APNs de Apple y enviar desde el servidor.
- **Compras dentro de la app** para el PRO individual (StoreKit / RevenueCat), si Apple lo pide o si interesa.
- **iPad**: revisar la pizarra y el resto en pantalla grande y añadir capturas de iPad.
- **Android** con el mismo Capacitor (hoy es Median): una sola base para las dos tiendas.
