# Memoria del proyecto — CoachBase AI

Última actualización: 2026-11-16

## Qué es
App web (React + Vite, `src/App.jsx` ~23k líneas) desplegada en Netlify (sitio `coachbase-ai`),
con funciones serverless en `netlify/functions/`. Versión 2.66.0. Master = ebldigital92@gmail.com.

## Datos: de Airtable a Supabase (2026-10-12)
- **Supabase**: proyecto `vjsowjjdeufpeiwmtnmr` ("Edubermejo92's Project", eu-central-1, plan Free),
  org `acudznspixnotjeqmppz` (cuenta edubermejo92). 16 tablas en `public` con los mismos ids `rec…`
  que Airtable, una columna por campo, enlaces como `text[]` por los dos lados + trigger
  `_sincronizar_enlaces` (tabla `_enlaces`), `_orden` para conservar el orden de Airtable.
  RLS activado SIN políticas: solo la service_role (funciones de Netlify). Bucket privado `coachbase`.
- Un intento anterior (26-jul, sin datos) se apartó al esquema `coachbase_julio` (no se borró: el
  sistema de permisos de la sesión bloquea los DROP). Su trigger `on_auth_user_created` en
  auth.users sigue puesto apuntando a ese esquema (no tengo permiso sobre auth.users).
- **2026-10-12: la app ya funciona sobre Supabase** (copia completa y verificada; ver ACCIONES_FUTURAS).
- **Airtable** (base `appDVtUWdtfzkV1sA`, 16 tablas) sigue intacta como respaldo (ya no se escribe en ella).
- Arquitectura elegida: **adaptador**. `airtable.mts`/`stripe.mts` siguen llamando a la API REST de
  Airtable; `netlify/lib/supabase-airtable.mts` intercepta esas llamadas y contesta desde Supabase
  (PostgREST + Storage). Se activa solo con `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`; quitarlas
  = volver a Airtable. Motivo: no reescribir ~3.000 líneas de lógica de permisos sobre datos de menores.
- Fuente única de la estructura: `netlify/lib/esquema-coachbase.mts` → `npm run sql` genera
  `supabase/migrations/20261012120000_coachbase.sql` (ya aplicada en Supabase).
- Migración de datos: `netlify/functions/migrar.mts`, de un solo uso, por pasos (límite 10 s de
  Netlify), protegida con `MIGRAR_CLAVE`, se niega si Supabase ya tiene datos.
- Auth: propia (PBKDF2 + sesiones HMAC). AUTH_SECRET → si no existe, AIRTABLE_TOKEN → si no,
  SUPABASE_SERVICE_ROLE_KEY. Quitar AIRTABLE_TOKEN sin AUTH_SECRET cierra todas las sesiones.

## Avisos push (2026-10-12, v2.67.0)
- Web Push propio (`netlify/lib/webpush.mts`, sin la librería web-push: es CommonJS y rompe al
  empaquetar en Netlify). Verificado en pruebas con http_ece + firma VAPID.
- Tablas Supabase `push_suscripciones`, `push_programados`, `push_enviados`; `_secreto()` lee Vault.
  Claves VAPID en Vault de `vjsowjjdeufpeiwmtnmr` (`vapid_publica`, `vapid_privada`).
- Reglas en `netlify/lib/avisos.mts`; funciones programadas avisos-reglas (*/5) y avisos-reloj (cada min).
- La convocatoria se marca como enviada al pulsar WhatsApp/Copiar (`?res=convocatoria-enviada`
  → tabla Convocatorias, una por equipo y día).
- Pestaña de la app: `src/App.jsx` lee `?tab=` al entrar (solo si el rol tiene ese apartado).
- Decidido con Edu: avisos de convocatoria/partido solo al cuerpo técnico (no a familias).

## Sincronización sin conexión (2026-10-12, v2.68.0)
- Pedida por Edu "como Cat Health Tracker". Elegido: cola sin conexión + icono/botón + refresco
  entre dispositivos. NO elegido: subir a la nube lo que hoy vive solo en el móvil (jugadas de
  pizarra, borrador de entreno, historial de llamadas).
- `src/sincro.js` (sin React, probado en Node) + `cbFetch` en App.jsx decide qué va a la cola.
  Respuesta en cola = 202 `{ok:true, queued:true}`; los mensajes de guardado dicen "Guardado
  en este móvil · se subirá solo" en vez de "Sincronizado".
- Arreglado de paso: al abrir la app se subía la copia local de la asistencia y del pase de
  lista sin leer antes la de la nube (podía pisar lo de otro entrenador). Ahora solo se sube si
  el contenido cambió respecto a lo último leído (asistBaseRef / attBaseRef).
- Diferencia con Cat Health: allí todo vive en el móvil y se sube; aquí la nube manda y el móvil
  guarda lo pendiente. Las altas sin clave local (actas ya tenían su reintento, partes con foto)
  siguen sin cola.

## Superwall (paywalls y tests A/B en la web, v2.70.0)
- SDK web `@superwall/paywalls-js` 0.3.2 (fijado). Todo en `src/superwall.js`; App.jsx solo llama
  a sus funciones. **Sin `VITE_SUPERWALL_WEB_KEY` no se carga nada** (ni el código del SDK, que va
  con import() dinámico) y la app funciona como antes. La clave es la pk_ de una app **Web** del
  panel de Superwall: las de iOS (pk_uhuICu…) y Android (pk_xLJx1…) no valen para la web.
  Es de compilación (Vite): tras ponerla en Netlify hace falta un deploy nuevo.
- Decidido con Edu: **Stripe sigue cobrando y decidiendo quién es PRO**. PurchaseController propio;
  el botón de compra del paywall no cobra en Superwall: el SDK emite `transaction_start` y se abre
  nuestro checkout (`goCheckout`). Los productos del paywall deben llamarse `mensual`, `temporada`,
  `club_s|m|l` (o el price_id de Stripe) y NO usar el checkout de Stripe de Superwall.
  Estado: `setSubscriptionStatus` con `isPro` (entitlement `pro`). "Restaurar" = releer la suscripción.
- Solo cuerpo técnico con cuenta real: ni familias, ni jugadores, ni máster, ni demo.
  identify = `session.userId` (id rec… de la cuenta); reset al cerrar sesión.
- Placements: `funcion_pro` (param `funcion`: video, discipline, cargas, general o la clave del
  apartado bloqueado) y `fin_prueba` (param `dias`). Si no hay campaña, falla o no hay clave,
  se hace lo de siempre (aviso PRO / pantalla Premium).
- Atributos: rol, plan (pro/gratis), enPrueba, diasPrueba, enClub, categoria, futbol7, jugadores,
  idioma, comunidad. `sw.page(tab)` en cada cambio de apartado.
- Vista previa: abrir la app con `?sw_test=1` (modo prueba, compras simuladas) y `?sw_test=0` lo quita.
- Enlaces desde el paywall: `?tab=alineacion` o `coachbase://alineacion` abren ese apartado.
- WASM del motor de reglas: vite.config.js (`superscriptSoloUrl`) obliga a cargarlo por URL desde
  /assets (1,2 MB, solo si Superwall está activo); la carga por defecto rompe el build de Vite.
- Desde el contenedor de Claude no hay red a superwall.com (proxy 403): no se pudo leer la
  documentación ni ver un paywall real; probado que sin clave no cambia nada y que con clave
  (sin red) vuelve a lo de siempre sin errores.

## Pizarra 3D (v2.78.0)
- Motor en `src/pizarra3d.js` con Three.js 0.185.0 (fijado). Se carga con import() al pulsar «3D»
  en la pizarra: chunk aparte de ~145 KB gzip que no pesa en el resto de la app.
- Pinta la pizarra tal cual (fichas y trazos del campo entero 1000×640; el rectángulo de cal
  12..988 × 12..628 = campo de 105×68 m). Solo en el campo entero: los tableros de ABP tienen
  otra escala y avisan. Mismo candado PRO que PNG y vídeo.
- Vistas tribuna / cenital / detrás de cada portería / esquina, con juego propio en vertical
  (móvil) mirando el campo a lo largo. Pasos de la pizarra animados; foto PNG y vídeo
  (MediaRecorder del lienzo WebGL; mp4 si el navegador puede, si no webm).
- El visor va en un portal a <body>: la pizarra a pantalla completa en móvil va girada con
  transform y un fixed dentro de un padre transformado se descoloca.
- Creador de jugadas 3D (v2.79.0), pestaña «Crear jugada» del visor o Jugadas → «Nueva jugada
  3D»: campo a la izquierda y pasos a la derecha (debajo en móvil vertical). Acciones: pase,
  desmarque, conducción, arrastra defensa, dobla, presión y tiro; «a la vez» junta acciones en
  un paso. `src/jugada3d.js` (funciones puras) las convierte en movimientos con tiempos; el
  motor las reproduce (`reproducirPaso`) con el balón de pie en pie. Se eligen jugadores con
  botones o tocándolos en el 3D, y destinos tocando el césped.
- Se guarda como una jugada más (`plays`, con `jugada3d: { acciones, balonEn }` y las flechas
  numeradas como trazos 2D), así se comparte con el equipo y se ve en 2D. Vídeo con rótulos
  (nombre de la jugada + paso) compuestos en un lienzo 2D encima del 3D.

## Pretemporada por equipo (v2.81.0)
- Ya no hay plan fijo en la app: el de ejemplo (Infantil B, S1–S12 de septiembre) se retiró a
  petición de Edu ("cada entrenador tiene su forma de hacer pretemporada"). Cada equipo crea la
  suya en Temporada → Pretemporada: semanas (fase, desde/hasta, idea) con sesiones (minutos,
  RPE, prioridad, carga, objetivo, bloques). Se numeran solas S1, S2… y se reparten por los
  días de entreno; salen en Calendario y se cargan en Entrenamiento como antes.
- Nube: `equipos.pretemporada` (JSON, solo Supabase, fldPretemp0radaQ7), recurso
  `res=pretemporada` (mismas reglas que cargas; valida forma y tamaño), en la cola sin conexión.
- Edita quien tiene `editTraining`; la demo es de solo lectura.
- Limpieza hecha: en Supabase se quitaron las referencias `plan`/`p` al plan viejo en
  `cargas_fisicas` del Infantil B; en los dispositivos, un objetivo de Entrenamiento que
  venga del plan viejo ("S1 · Reentrada colectiva — …") se vacía al abrir (PT_EJEMPLO_RETIRADO).

## Retransmisión en directo (v2.82.0)
- Idea sacada del anuncio de la competencia (DirigeTuClub): en Modo partido, «📡 Retransmitir»
  crea un enlace por equipo (`/vivo/?c=<16 letras>`) que se manda por WhatsApp. La familia lo abre
  sin cuenta: marcador, minuto en marcha, goles con asistencia, «Avisarme de los goles» (push)
  y el «¡GOOOL!» a pantalla completa con sonido/vibración opcional.
- Página aparte y estática `public/vivo/index.html` (no carga la app). Lee `res=vivo` cada 4 s
  (15 s en segundo plano); la respuesta va cacheada 3 s en el CDN de Netlify por código, así mil
  espectadores no son mil lecturas en Supabase. `?demo=1` enseña un partido de ejemplo.
- Nube (solo Supabase): tablas `retransmisiones` (codigo, equipo, datos JSON, activa) y
  `vivo_avisos` (suscripciones push del público, máx. 2000 por enlace). `netlify/lib/vivo.mts`
  limpia lo que llega (lista blanca: nada de plantilla ni notas; del rival no sale ningún nombre;
  escudos solo https o "/") y decide los avisos: gol, descanso y final, una sola vez cada uno
  (`push_enviados`, `avisarVivo` en avisos.mts).
- Recursos: `res=vivo` (público: GET datos / m=1 manifiesto / POST y DELETE suscripción),
  `res=retransmision` (crear o desactivar, con puedeEquipo) y `res=retransmision-datos`
  (el estado del partido; en la cola sin conexión).
- En la app: el estado sale del partido en curso (`datosVivo()`), se manda solo con 0,9 s de
  calma. Al marcar un gol propio pregunta «¿Asistencia de…?». Nombres por defecto «nombre e
  inicial» (menores), se puede cambiar a completo o dorsal. Guardar el acta = final. El enlace
  sigue valiendo para los siguientes partidos hasta que se desactiva (y entonces caen las
  suscripciones). En iPhone el aviso solo llega con la página añadida a la pantalla de inicio.

## Selector de equipo en la cabecera (v3.25.7, rama `claude/selector-equipo`, 16 dic 2026)
- Para quien lleva dos equipos del mismo club (petición para Juan Pablo). Tocar el nombre del equipo
  arriba abre «Cambiar de equipo»: «Mis equipos» (los equipos en los que ha estado, recordados en
  el dispositivo: localStorage `cb_mis_equipos:<usuario>`, máx. 8, con ✕ para quitar), «Otros
  equipos del club» (airTeams filtrado por club) y «Añadir equipo» (airCrearEquipo).
- Cambia con airCambiarEquipo, el mismo camino que Mi cuenta: el backend solo deja cambiarse dentro
  del club propio. No sale en la demo, ni a cuentas de club, familias o jugadores.
- La cuenta sigue apuntando a un equipo cada vez (campo Equipo de la ficha); no hay tablas nuevas.

## Plan gratis: hasta 30 jugadores (v3.25.6, 16 dic 2026)
- Decisión de Edu: el plan gratis pasa de 14 a 30 jugadores (`LIMITS.free.players`).
- Arreglo: `lim` (topes de jugadores, vídeo y usuarios) salía solo del campo Plan de la cuenta, así
  que un PRO por Stripe o en prueba con Plan «Gratis» tenía los topes del gratis. Ahora usa `isPro`.

## «Editar entreno» desde Inicio (v3.25.2, rama `claude/editar-entreno`, 16 dic 2026)
- Lo dejó a medias ChatGPT (se quedó sin créditos). Problemas: Inicio usaba el objetivo entero como
  titular (un objetivo largo ocupaba casi toda la pantalla) y «Abrir sesión» cargaba una COPIA en el
  planificador, así que «Guardar sesión» publicaba otro entrenamiento para el mismo día.
- Ahora `trainMeta.pubRec` = la sesión publicada que se edita. `editarSesionPublicada` la carga
  (también `usarPlantilla` con una sesión publicada) y aparta el borrador que hubiera en
  localStorage (`cb_train_<equipo>_apartado`, «Recuperar borrador»). `guardarSesion` → si hay
  pubRec, `actualizarSesion` hace PATCH ?res=plantillas&id (el servidor ya acepta fecha y hora).
  El segundo entrenador sigue mandando propuesta. IA y plan de temporada empiezan sesión nueva.
- Inicio: botón «Editar entreno» si hay sesión publicada hoy y se puede editar; titular = primera
  frase del objetivo (≤70 caracteres, 2 líneas como mucho), el texto entero en el title.
- `pruebas43`: la prueba de avisos de material dependía de la hora (current_date en UTC frente a
  la fecha de Madrid) y fallaba de noche; ahora usa una fecha fija.

## Asistente IA: chat PRO con Claude Haiku 5.5 (v3.21.0–3.21.1, rama `claude/chat-ia`, unida a producción el 13 dic 2026)
Todo el detalle en `CHAT_IA.md`. Resumen:
- Botón flotante (no en Modo partido) → panel con historial, contador mensual y estado. Solo cuerpo
  técnico y dirección; nunca familia ni jugador. PRO = mismo criterio que `isPro` (Stripe vigente,
  «Prueba hasta», club Chamartín Vergara, Master), comprobado en el servidor en cada consulta.
- `netlify/functions/chat-ia.mts` (SDK `@anthropic-ai/sdk`, modelo `claude-haiku-5-5`, esfuerzo bajo,
  máx. 3000 tokens de salida). Instrucciones + biblioteca en caché compartida; datos del equipo en
  caché por conversación. `netlify/lib/chat-ia.mts`: contexto desde Supabase y seudónimos JG01…
  (los nombres nunca salen hacia Anthropic; la respuesta se restaura en el servidor). Nada de salud.
- Cupo: `CHAT_IA_LIMITE` (100/mes, mes natural de Madrid), reserva atómica en Postgres, 5/min, 1000
  caracteres. `CHAT_IA_ACTIVO=no` lo apaga. Sin `ANTHROPIC_API_KEY` → «no disponible».
- Tablas nuevas (`chat_ia_uso`, `chat_ia_mensajes`, cascada al borrar usuario/equipo); migración
  `20261212120000_chat_ia.sql` **aplicada** en Supabase el 12 dic (RLS sin políticas; funciones solo para service_role).
- Arreglo de paso en `estadisticas.js`: `partidosEstimados({..., hasta})`. La convocatoria de un
  partido que aún no se ha jugado sumaba 35' estimados a cada convocado (en Estadísticas y en
  «menos participación»); ahora solo cuenta hasta hoy.
- Pruebas: `pruebas/pruebas42.mjs` (67). Navegador: gratis ve el candado, PRO pregunta y ve nombres,
  «Jugador 7» llega a la IA como su código, historial al reabrir, escritorio, oculto en Modo partido.

- v3.21.1 (13 dic, tras la prueba real de Edu en Infantil B): minutos = los de Estadísticas (la app los
  manda), ranking con su criterio; disponibilidad como la app; alineación y entrenamiento con esquema
  JSON y cuadrados en el servidor (titulares exactos solo disponibles; bloques que suman lo pedido);
  visor sin asteriscos. `pruebas/todas.mjs` ya cuenta bien el resumen de cada archivo (antes los
  avisos por stderr lo tapaban): 1023 ✓ / 1162 ✓.

- v3.21.4 (misma rama, SIN FUSIONAR): el asistente pasa a ser un agente. Herramientas
  (lib/chat-ia.mts `herramientas`, `interpretarHerramientas`, `textoEstadoApp`): poner_alineacion,
  cambiar_en_alineacion, cambiar_sistema, editar_convocatoria, crear_entrenamiento,
  publicar_entrenamiento, ir_a_seccion, filtradas por permisos. El cliente manda `estadoApp` y
  `permisos`; el servidor devuelve `acciones` y App.ejecutarAccionesIA las aplica y devuelve
  {lineas, seccion, deshacer}. Fuera los botones y enlaces de WhatsApp del chat (Edu: WhatsApp se
  envía desde cada pantalla). Chat: «Ver en …» y «Deshacer».
- v3.21.3 (misma rama): acciones también para alineación y convocatoria (ChatIA.leerAlineacion;
  App.aplicarAlineacionIA / convocarIA) y enlaces de WhatsApp que además lo dejan hecho. Las
  peticiones de convocatoria van por la vía estructurada de la alineación.
- v3.21.2 (rama `claude/chat-crear-entreno`, SIN FUSIONAR): botones «Crear en Entrenamiento» y
  «Enviar al equipo» bajo cada sesión del asistente (ChatIA.leerEntrenamiento lee el formato de
  textoEntrenamiento; App.crearEntrenoDesdeIA monta trainBlocks/trainMeta o usa publicarSesion).

## Publicidad: entrenador gratis y familias, y AdMob en iOS preparado (v3.20.0, 9 dic 2026)
- Decisión de Edu (9 dic): publicidad para el entrenador con plan gratis que no paga ni está en prueba
  **y para las familias** (cuenta de adulto que nunca paga). Nunca jugadores (pueden ser menores), nunca
  cuentas de club/director/segundo/delegado, PRO, prueba, Master, demo ni el Chamartín (ni sus familias).
- `verPublicidad` (App.jsx) gobierna los dos banners: AdSense en la web (sigue apagado, IDs XXXX) y AdMob en
  la app de iPhone (`src/admob.js`, plugin `@capacitor-community/admob` 9.0.0 enlazado en CapApp-SPM).
- AdMob va APAGADO hasta que exista `VITE_ADMOB_IOS_BANNER_ID`. Anuncios no personalizados (npa), contenido
  «General», consentimiento RGPD con el formulario de Google (UMP) antes del primer anuncio y **sin** pedir el
  permiso de seguimiento de Apple (ATT). Enlace «Privacidad de los anuncios» bajo el contenido.
- El alto del banner se publica en `--admob-alto`: la barra inferior, el botón flotante y `#cb-main` suben.
- `Info.plist` lleva el `GADApplicationIdentifier` de PRUEBA de Google (la SDK lo exige para arrancar):
  cambiarlo por el real antes de publicar con anuncios.
- Prueba: `pruebas/pruebas41.mjs` evalúa la condición real con 14 tipos de cuenta y los criterios de admob.js.

## App de iPhone con Capacitor (v3.19.0, rama `claude/app-ios`, unida a producción el 8 dic 2026)
- Edu: publicar CoachBase AI en la App Store. Guía completa (vía, cambios, pasos de Apple Developer
  y App Store Connect, pruebas en iPhone, rechazos típicos): **`IOS_APP_STORE.md`**.
- Rama `claude/app-ios` sale de `feature/oauth-google-apple` (PR 1, sin fusionar).
- Capacitor 9 (CLI necesita Node 24; aquí se usó `npx -p node@24`), iOS con Swift Package Manager.
  Bundle `com.ebldigital.coachbaseai`, solo iPhone, iOS 16+. `capacitor.config.json` con
  `webDir: dist` (la web va DENTRO de la app). Plugins: app, filesystem, share, splash-screen,
  status-bar, haptics y `@capgo/capacitor-social-login` (Apple y Google nativos).
- `ios/App/App`: Info.plist (es base, arm64, permisos cámara/fotos, ITSAppUsesNonExemptEncryption
  NO, CFBundleURLTypes con `$(GOOGLE_REVERSED_CLIENT_ID)`, categoría deportes), App.entitlements
  (applesignin), PrivacyInfo.xcprivacy (sin tracking; nombre, email, user ID, fotos, salud, otro
  contenido; UserDefaults CA92.1). pbxproj: entitlements, manifiesto como recurso,
  `TARGETED_DEVICE_FAMILY = 1`, build setting `GOOGLE_REVERSED_CLIENT_ID`. Icono 1024 ampliado del
  maskable 512 (`recursos-ios/icono-1024.png`) y splash blanco con el logo.
- `src/plataforma.js` (+ `src/arranque-nativo.js`, importado el primero en main.jsx): solo en la
  app nativa: fetch de `/.netlify/...` → `https://coachbase-ai.netlify.app/...`; `<a download>` y
  `a.click()` con download → Filesystem (caché) + Share (hoja de compartir); `navigator.share`
  con el plugin; páginas sueltas (/privacidad, /eliminar-cuenta, /vivo, /documents) en Safari;
  `viewport-fit=cover`. `urlPublica()` para enlaces que se comparten (urlVivo, enlaceFicha). Sin
  service worker, sin AdSense (EN_WEBVIEW), sin aviso de versión nueva.
- **VENTAS = !ES_IOS**: en iOS sin Superwall (swActivo), sin pestaña Premium (allTabs/TODAS_TABS y
  efecto que devuelve a Inicio con el aviso), sin distintivo ni aviso de fin de prueba, sin
  checkout pendiente, sin «club» ni plan PRO preelegido en el registro, sin «Desbloquear con PRO»
  en la biblioteca; proModal con «No incluido en tu plan» y solo «Entendido» (pm.modalTitleApp,
  pm.modalOk). Justificación y riesgo (3.1.3(b) del PRO individual) en IOS_APP_STORE.md §5.
- Login: `oauthNativoDisponible` (Apple siempre en iOS; Google solo con VITE_GOOGLE_IOS_CLIENT_ID +
  VITE_GOOGLE_CLIENT_ID), `entrarNativo` (devuelve idToken y, para Apple, el código de
  autorización), botones con LogoApple/LogoGoogle; en la web siguen los de la web.
- Servidor: `netlify/lib/cors.mts` (conCors en airtable y stripe; solo orígenes de apps);
  audiencias Apple = APPLE_CLIENT_ID + Bundle ID (APPLE_BUNDLE_ID), Google = GOOGLE_CLIENT_ID +
  GOOGLE_IOS_CLIENT_ID; acción **`borrarCuenta`** (confirmar:true; no Master; también
  familia/jugador vía excepción de solo lectura) → cancela renovación en Stripe
  (cancel_at_period_end), revoca Apple (client_secret ES256 con APPLE_TEAM_ID/KEY_ID/PRIVATE_KEY;
  token + revoke), borra la fila de Usuarios y apunta el id en `netlify/lib/cuentas-borradas.mts`
  (Netlify Blobs, caché 60 s) para que su sesión dé 401 al momento.
- UI: Mi cuenta → Política de privacidad y **Eliminar mi cuenta** (escribir ELIMINAR; del.*).
  `session.proveedor` guarda con qué se entró por OAuth (para pedir el código de Apple al borrar).
- Páginas: /eliminar-cuenta (ya hay botón en la app) y /privacidad (salud, Google/Apple, app iPhone).
- Pruebas: pruebas39 (31, servidor) y pruebas40 (22, cliente y proyecto Xcode). Simulación en
  navegador de iOS (window.webkit.messageHandlers.bridge falso): 26 llamadas a la web pública, 0
  relativas; botón Apple; registro sin club; sin Premium; borrado de cuenta completo. Total
  844 ✓ / 983 ✓. No se ha podido compilar en Xcode aquí (Linux): el pbxproj se validó con un
  analizador y los plist con plistlib.

## Participación: si no se edita a mano, todos los convocados han jugado (v3.18.0)
- Edu: «Si no se edita a mano se supone que todos los convocados han jugado».
- `src/estadisticas.js`: MIN_ESTIMADOS_PARTIDO = 35 (antes MIN_ESTIMADOS_TITULAR).
  `partidosEstimados({ alineaciones, convocatorias, historial })` junta por fecha las
  alineaciones de cada partido y las convocatorias: las de la nube ({ Fecha, Convocados: [rec] },
  las mandadas por WhatsApp) y el historial del móvil (`calls`: { fecha, recs, ids }). Si hay
  convocatoria, participan todos los convocados; si no, el once de la alineación. Sin estimar los
  partidos con acta (por `partido` o por fecha). `minutosConEstimacion`: acta + a mano; si no hay
  minutos a mano, acta + estimados.
- App.jsx: `fuentesMinutos()` = alinPartidos + convsEnviadas + calls + historial; `saveCall`
  guarda ya `recs` además de `ids` (puesto), para no depender del orden de la plantilla.
- Datos reales (Infantil B): 0 convocatorias en la nube y 3 jornadas con once (J6, J7, J9); el
  historial de convocatorias de cada móvil solo lo ve ese móvil.
- pruebas36 (15).

## Minutos estimados con las alineaciones de cada partido (v3.17.0)
- Edu: «sí hay participación: he apuntado la alineación de cada partido… haz una media de que
  todos juegan los 35 minutos reglamentarios». Sin actas de «Iniciar partido» no hay minutos
  reales, pero el once de cada jornada sí está en `alineaciones_partidos` (EQ
  fldAlinPartidosQ8: { recPartido: { lineup: { puesto: recJugador }, fecha, j, rival } }).
- `src/estadisticas.js`: MIN_ESTIMADOS_TITULAR = 35, `partidosSoloAlineacion` (las que no tienen
  acta, por `partido` o por fecha), `titularEn`, `minutosEstimadosDe`. En App.jsx
  `minTemporada` = minutos del acta + estimados; `minTexto` pone «≈» si hay estimación. Se usa
  en Inicio (Menos participación, ya sin los jugadores de apoyo), Estadísticas (Menor
  participación) y la ficha del jugador, con la nota h.lessMinEst.
- Solo se sabe el once titular: los suplentes no suman (no hay convocatorias guardadas en la
  nube del Infantil B). En la nube hay 3 jornadas con once guardado (J6, J7, J9): Enrique ≈105,
  Santiago ≈70; con 0, Matteo (lesionado), Mateo Rivera e Iván Díez.
- pruebas36 (11).

## Asistencia y pase de lista guardados por jugador, no por puesto (v3.16.0)
- Edu: «Arregla lo de la asistencia guardada por puesto» (riesgo apuntado en v3.15.0).
- Antes: la asistencia del día (EQ.asistencia) y el pase de lista de Disciplina (EQ.paseLista)
  eran { día: { id: marca } } con el `id` del jugador = su puesto en la plantilla (jugFromAir:
  id i+1). Borrar a uno del medio y volver a cargar pasaba sus marcas al de al lado.
- Ahora se guardan con el `rec` del jugador. `src/asistencia.js` (puro): `porId` (guardado →
  pantalla por id), `paraGuardar` (pantalla → guardado, conservando las marcas de quien ya no
  está), `quedanPuestos`, `marcaGuardada`. En App.jsx el estado guardado es `asistGuardada` /
  `attGuardado`; `asistencia` y `attend` son useMemo de la traducción y `setAsistencia` /
  `setAttend` traducen de vuelta, así que el resto de la pantalla no ha cambiado (sigue con
  `[p.id]`). localStorage y la nube guardan ya el formato por rec.
- Lo antiguo (claves numéricas) se lee como antes (por puesto) y se convierte solo: cuando la
  asistencia de la nube y la plantilla cargada son del MISMO equipo (asistDeRef/attDeRef y
  plantillaDeRef) y quien la abre puede marcar (editSquad / editDiscipline), se pasa a rec y se
  sube. Si una app sin actualizar escribe por puesto encima, manda la marca de puesto (la más
  nueva) y se vuelve a convertir.
- Servidor `?res=hijo`: lee la marca del hijo por puesto o por su rec.
- Lo que ya estuviera descolocado por un borrado anterior a esta versión no se puede adivinar.
- Historial por jugador: sin ninguna marca dice «Todavía sin ninguna marca» (as.histNoMarks).
- Pruebas: pruebas35 (21, nueva) y pruebas7 (+3). Comprobado en navegador con el servidor de
  pruebas: lo antiguo se convierte al abrir la app; tras borrar al jugador 2, el 3 conserva su
  marca y nadie hereda la del borrado. Total 802 ✓ / 941 ✓.

## Revisión v3.11–v3.14 y arreglos de Inicio y Asistencia (v3.15.0)
- Edu pidió «Revisalo». Revisión del código de v3.11–v3.14 y del sentido futbolístico de los 20
  ejercicios PRO y las situaciones (diagramas de cada uno con todos los trazos):
  · Vídeo de la Pizarra (PizarraAnimada.grabarVideo): si se cerraba el vídeo o se cambiaba de
    ejercicio mientras grababa, la espera no terminaba nunca y el bucle de dibujo seguía gastando
    batería. Ahora `corte` (ref) se incrementa al desmontar o cambiar `ej`, suelta `alAcabar` y no
    descarga nada a medias.
  · Recuentos de jugadores que no cuadraban con la pizarra: ca-6segundos (4 contra 3),
    se-contra (4 atacan contra 3 + portero), se-cornerdef (contra 4), pro-in-transicion-minis
    (4 contra 3), pro-ju-repliegue (6 contra 3, petos 3, fácil 6 contra 2).
  · s-541-352-basculacion: en las dos bandas sale el medio de banda y cubre el carrilero (antes
    una banda de una manera y la otra de otra, y la clave decía «carrilero contra carrilero»).
- Edu: «si selecciono 1-4-4-2 somos nosotros tanto en ataque como en defensa». Antes salían las 3
  propias y luego las de otros sistemas cuando el rival juega con el nuestro (1-5-4-1 nosotros
  aunque hubieras elegido 1-4-4-2). Ahora 24 situaciones: cada sistema, como «nosotros», contra
  cada uno de los otros tres, una en ataque y otra en defensa. Las 12 nuevas (segunda tanda en
  src/situaciones.js): 442-433-presion, 442-352-pasillo, 442-541-contra, 433-442-extremo,
  433-352-presion, 433-541-largo, 352-442-saltar, 352-433-hueco, 352-541-espalda,
  541-442-segunda, 541-433-extremos, 541-352-cambio. La lista de la Pizarra solo enseña las de
  nuestro sistema, ordenadas por rival y ataque antes que defensa. Se quita «w.whenRival».
- Inicio, «vs» del próximo partido: comparaba las 6 primeras letras del club («club d») con el
  local, así que «C.D. CHAMARTIN VERGARA - ALCOBENDAS "B"» salía como rival del Infantil B.
  rivalProx y rivalClub usan ya `rivalDeFixture` (ladoNuestro con nucleoClub).
- Inicio, «Menos participación»: en Supabase no hay minutos de nadie (solo un acta de prueba de
  agosto sin minutos), y la tarjeta pintaba los tres dorsales más bajos con 0 min (#1, #5, #6),
  que eran de los que más juegan. Sin ningún minuto registrado ahora dice cómo se apuntan
  (h.lessMinEmpty); en Estadísticas, igual (sin barras a cero).
- Asistencia, historial por jugador: el % se calculaba sobre todos los días con lista del equipo;
  quien llegó tarde (Francisco Vinagre, 3 de 28, «no ha faltado ningún día») salía el primero con
  11 %. Ahora solo cuentan los días con marca de ese jugador (historial, attPct de Estadísticas y
  `?res=hijo` en el servidor). Sin ninguna marca: «—» y al final de la lista.
- Ojo: la asistencia se guardaba por `p.id` (posición en la plantilla). Arreglado en v3.16.0.
- pruebas34 (54), pruebas7 actualizada. Total 778 ✓ / 917 ✓.

## Pack PRO de la biblioteca (v3.14.0)
- Edu pidió coger la información de una web de ejercicios sin nombrarla y venderla como premium.
  NO se hizo: sería usar contenido ajeno sin permiso (y la web ni siquiera carga desde aquí). Se
  acordó (opciones 1 + 3): contenido PRO propio sobre temas avanzados y marcarlo como PRO.
- `src/biblioteca/premium.js`: 20 ejercicios originales (`premium: true`, alevín 3, infantil 4,
  cadete 4, juvenil 4, senior 5) con su fase (enAtaque/enDefensa dentro). Las 12 situaciones de
  partido también son `premium: true`.
- UI: ChipPro «★ PRO» en tarjetas, detalle y listas de la Pizarra; filtro «★ Pack PRO» en la
  Biblioteca; sin PRO el detalle enseña objetivo, fase, datos y la pizarra quieta con 🔒 y
  «Desbloquear con PRO» (proAlert), y copiar/añadir piden PRO; en la Pizarra abrir un ejercicio
  PRO o una situación sin PRO llama a onPro. Nueva fila en Premium (PRO_FEATURES: proLib).
- Ojo: con la configuración de planes actual, Biblioteca y Pizarra ya son pestañas PRO para el
  plan gratis; el candado por ejercicio actúa si esas pestañas se abren al gratis.
- pruebas34 (53).

## Ataque o defensa, mensaje de la Pizarra y situaciones de partido (v3.13.0)
- Edu: «Pon el objetivo de ataque o defensa de cada uno en cada entreno, y un mensaje en Pizarra
  que diga Usa la pizarra para el partido o selecciona el entrenamiento que prefieras. Añade
  situaciones de partido entre 1-4-4-2, 1-4-3-3, 1-3-5-2 y 1-5-4-1 que pueden suceder».
- `src/biblioteca/fases.js`: cada ejercicio con `ataque` y/o `defensa` (objetivo en esa fase);
  index.js añade `fase` (ataque | defensa | ambas), `enAtaque`, `enDefensa`. 28 de ataque, 10 de
  defensa, 12 de las dos. Se ve en tarjetas, detalle, menú y vídeo de la Pizarra (FaseChip,
  TextosFase), se filtra (chips; «ambas» cuenta en los dos filtros), va en la copia del club
  (ficha.fase/enAtaque/enDefensa) y en el Word.
- Pizarra: `AvisoPizarra` arriba («Usa la pizarra para el partido o selecciona el entrenamiento
  que prefieras») con «⚽ Situaciones de partido» y «🎯 Elegir entrenamiento», que abren
  `PanelElegir` en el sitio del campo (`elegir`). El campo sigue debajo para dibujar.
- `src/situaciones.js` (carga con import()): SISTEMAS con dorsal, puesto y sitio de cada uno;
  `equipo()` coloca un sistema con k (compacto) y dx (altura) y el rival en espejo; 12
  situaciones de 11 contra 11 (los 6 enfrentamientos; cada sistema 3 veces como «nosotros», con
  ataque y defensa), cada una con objetivo, pasos (= fases) y claves. En la Pizarra: elegir
  «Nuestro sistema» y Ataque/Defensa; salen las nuestras y, aparte, las de los otros cuando el
  rival juega con nuestro sistema (fase invertida). Se abren en el mismo VideoPanel (sin copiar
  al club ni añadir a la sesión: `tipo: "situacion"`).
- pruebas34 (51).

## El vídeo de cada ejercicio, en la Pizarra (v3.12.0)
- Edu: «En pizarra tiene que salir el vídeo en mobile por cada ejercicio seleccionado, y en el vídeo
  se puede pausar, descargar, guardar…».
- Pizarra → «Ejercicios recomendados» tiene dos pestañas: «▶ Con vídeo» (los 50 de la biblioteca,
  filtrados de entrada por la categoría del equipo, con buscador y agrupados por objetivo) y
  «Rápidos» (los de siempre, que solo colocan fichas).
- Elegir uno (o «Abrir en la pizarra» desde la Biblioteca o desde un bloque del Entrenamiento)
  enseña `VideoPanel` en el sitio del campo (Whiteboard, estado `videoEj`): PizarraAnimada con
  reproducir/pausa/paso a paso/½×/exterior, «⬇ Descargar vídeo» (MP4) y, hecho el vídeo, barra
  «Vídeo listo» con Descargar y «📤 Compartir» (navigator.share con el archivo, si el móvil
  puede). Debajo: Guardar en Jugadas (con su animación y `encuadre`, que loadPlay respeta),
  Editar en la pizarra (`cargarLib`), Ver en 3D, Añadir a la sesión y Copiar a mi equipo / club
  (callbacks de App: `copiarAlClub` ahora devuelve el mensaje). Ficha plegable con objetivo,
  material, claves, errores y variantes. Mientras se ve el vídeo se ocultan las herramientas de
  dibujo. Ver el vídeo es libre; descargarlo, guardarlo, editarlo y el 3D, PRO.

## Vídeo de cada entrenamiento (v3.11.1)
- Edu: «crea por cada entrenamiento un vídeo interactivo en la pizarra donde se pongan los conos y
  las setas y las fichas de los jugadores, el balón y las flechas se muevan; sin repetidos».
- La pizarra animada (PizarraAnimada) ya era ese vídeo interactivo; ahora además:
  - los 50 tienen conos o setas colocados (16 no tenían: se añadieron con su sentido y su material),
    y en todos se mueven jugadores y viaja el balón (3 solo movían el balón);
  - «⏺ Vídeo» (PRO) descarga una pasada entera: cada fotograma es el SVG pintado en un lienzo de
    1280 px con el título arriba y «Paso n de N» + el texto del paso abajo. MP4 H.264 con
    configMp4/grabarMp4 (WebM con MediaRecorder si no se puede). Probado: «gana-al-guardian.mp4».
- pruebas34 (45): además, conos/setas en todos, movimiento en todos y ninguna secuencia repetida.

## Biblioteca de entrenamientos y pizarra mejorada (v3.11.0, rama `claude/biblioteca-entrenamientos`)
- Edu: mejorar la pizarra (2D y 3D), crear una biblioteca de entrenamientos reales por categoría
  que cada club pueda copiar y editar, montar sesiones arrastrando, y que cada entrenamiento tenga
  su propia animación en la pizarra (fichas, balón y flechas moviéndose), sin repetidos.
- **Rama nueva** `claude/biblioteca-entrenamientos` (Netlify publica la de producción
  `claude/coachbase-chamartín-documento-hy5fa3`: esto NO está en producción hasta unirlo).
- **Contenido** `src/biblioteca/` (base.js + un archivo por categoría + index.js): 50 ejercicios
  originales escritos para CoachBase. Prebenjamín 6, benjamín 7, alevín 7, infantil 7, cadete 7,
  juvenil 8, senior 8. Objetivos: calentamiento, técnica, táctica, físico integrado, porteros, ABP
  (desde alevín) y vuelta a la calma. Cada uno: título, objetivo, duración, jugadores, espacio,
  material (claves de MATERIAL), pasos, variantes fácil/difícil, puntos clave y errores típicos.
  Se escriben EN METROS desde el centro del campo (`P(x, y)`), con `zona` = [cx, cy, largo, ancho];
  `ejercicio()` calcula encuadre 25:16 y `escala` de fichas (se puede forzar con `escala`).
  Cada PASO del texto = una fase del motor (acciones con `a()` = a la vez). Se carga con import()
  al abrir Biblioteca o Entrenamiento (chunk aparte). Solo en español (los botones, en 5 idiomas).
- **Motor** `src/jugada3d.js`, todo aditivo: comodines (`neutral`), `por` (puntos de paso en
  desmarque/conducción), `tiro.hacia`, `opciones.dir` en construirJugada/pasosDeJugada, y
  `posicionesEn(jug, n, t)` / `puntoEnRuta` para la animación 2D. Sin esos campos sale idéntico:
  `pruebas/fijas/jugadas-modelo-antes.json` es la foto de las 9 jugadas de ejemplo de antes.
- **Pizarra 2D** (App.jsx): `FichaPizarra` es el único dibujo de fichas (pizarra, miniaturas de
  Jugadas, ExerciseBoard). Balón con gajos; conos naranjas y setas amarillas (como en el 3D);
  comodín amarillo; pica, escalera, valla; miniportería con `rot` (sin `rot`, el dibujo de
  siempre); herramienta Girar. Menú Vista: modo exterior (`cb_wb_exterior`), colores de equipo
  (`COLORES_EQUIPO`, se guardan en la jugada como `colores`) y tamaño de fichas (`escala`). Entre
  pasos las fichas se desplazan (`animarFichas`). Conducción con `curva` = zigzag por toda la ruta.
- **3D** (`pizarra3d.js`): opciones `colores` y `exagera`; material nuevo; comodín; `enfocar(rect)`
  encuadra la cámara en la zona del ejercicio.
- **Pantalla**: el apartado `ejercicios` se llama ahora «Biblioteca» (mismo id: no se tocó la
  configuración de menús por rol). `renderBiblioteca`: buscador y filtros (categoría, de entrada la
  del equipo por su nombre; objetivo; duración; material). Detalle con `PizarraAnimada` (vídeo
  interactivo: reproducir, pausa, paso anterior/siguiente, ½×, exterior; flechas que se dibujan al
  recorrerse) y `Biblio3D` (portal, paso a paso). 3D y abrir en la pizarra = PRO; mirar, gratis.
  Los 35 ejercicios de antes siguen debajo como «Ejercicios rápidos para la pizarra».
- **Copiar a mi club**: `copiarAlClub` → guion (`?res=plantillas`, plantilla:true) con un bloque
  `bloqueDeBiblioteca` que copia TODO (ficha de textos, board con tokens/shapes/encuadre/escala y
  jugada3d). Para el equipo o compartido con todo el club. Se edita con `EditorGuion` (✎): textos,
  minutos, parte, material y cambiar la pizarra por una jugada guardada. El original no cambia.
- **Sesión**: bloques con `fase` inicio/principal/final (`PARTES_SESION`), ordenados por parte,
  arrastrar y soltar con el asa ⠿ (pointer events + elementFromPoint, vale con el dedo) y botones
  ▲▼ + selector de parte. «⧉ Duplicar» en guiones y sesiones publicadas: otra fecha (y otra
  categoría si dirige el club). En su equipo pasa por `publicarSesion` (el segundo propone).
  El Word incluye objetivo y pasos de los bloques de la biblioteca; el material se agrupa.
- **Permisos en el servidor** (`?res=plantillas`): escribir pide club/director/entrenador/segundo
  (o Master); POST solo en equipos propios (`puedeEquipo`) y club propio (`puedeClub`); PATCH y
  DELETE solo si el guion es de un equipo suyo o, para la dirección, de su club. `usar=1` libre.
- Pruebas: `pruebas34.mjs` (43): compatibilidad, biblioteca completa (campos, pasos = fases,
  dentro de su espacio, sin solapes, sin animaciones repetidas), animación 2D y permisos.
  Navegador: copiar / editar / arrastrar / duplicar probados con la función real sobre datos de
  prueba (servidor local con pruebas/run.mjs); 3D y pizarra en escritorio; móvil 360–412 sin
  desbordes (medir-ancho ahora visita «Biblioteca»).

## Clubes de Madrid en orden y la demo de un toque (v3.10.0)
- «En nombre de tu club añade todos los equipos de Madrid en orden alfabético y mejora el
  funcionamiento de ver la demo sin registrarse» (Edu, 3 dic 2026).
- **Clubes**: la lista sale a `src/clubesMadrid.js` (62 clubes: los 41 que había más los de Madrid
  capital y la Comunidad de los que hay constancia), sin repetidos y en orden alfabético por el
  nombre propio sin las siglas (`ordenClub`: «CD Canillas» en la C, «Club Atlético de Madrid» en
  la A). El buscador ignora puntos («c.d. canill» encuentra «CD Canillas») y el índice de letras
  usa la misma letra. Los clubes ya dados de alta en la app se mezclan en el mismo orden.
  **No es el censo completo**: la web de la RFFM y la Wikipedia están fuera de la red de la
  sesión (proxy 403), y no se inventaron nombres -uno mal escrito crearía un club duplicado-.
  Para el listado completo hay que permitir www.rffm.es e importarlo. Pruebas en pruebas33.
- **Demo**: «Ver la demo sin registrarme» entra al momento como entrenador (antes, una pantalla
  intermedia con siete roles en letra de 10 px). En la barra de la demo, «Ver como [rol ▾]» cambia
  de rol sin salir (nombres cortos: Club, Director, Entrenador, Segundo, Delegado, Familia,
  Jugador). La pantalla de roles sigue para quien escribe demo/demo en el acceso.

## La pantalla de iniciar sesión (v3.9.9)
- «Mejora también la pantalla de iniciar sesión» (Edu, 3 dic 2026).
- Título y subtítulo («Entra en tu cuenta»), y un `<form>` de verdad: la tecla «Ir» del móvil
  entra y los gestores de contraseñas reconocen el acceso.
- **Recuerda el último correo** con el que se entró en ese móvil (`cb_ult_email`, se guarda solo
  al entrar bien).
- **«¿Querías decir …@gmail.com?»** para erratas de dominio (gmial.com, hotmal.com, gmail.es,
  outlok.com…), en acceso, registro y recuperar contraseña. Solo sugiere; se aplica tocándolo.
  `src/correo.js` (`sugerirCorreo`, distancia de edición ≤ 2 contra los proveedores comunes),
  pruebas en pruebas32.
- El botón ya no se apaga en gris mientras falta algo (parecía roto): se pulsa y dice «Escribe tu
  correo y tu contraseña». El error sale justo encima del botón, no arriba del todo.
- «¿Has olvidado tu contraseña?» al lado de la etiqueta de la contraseña, donde se busca.
- Abajo, «¿Todavía no tienes cuenta?» con **«Crear cuenta gratis»** (va al registro de
  entrenador) y el enlace para quien su club ya dio de alta.
- Las contraseñas vacías decían «••••••••» de ejemplo y parecían rellenas: ahora «Tu contraseña» y
  «Crea una contraseña».

## El registro, más corto y con el entrenador primero (v3.9.8)
- «Mejora el UX y UI y CRO de esta parte de la app» (Edu, 3 dic 2026, captura del registro en
  oscuro: tres tarjetas enormes y «Somos un club» marcado).
- **Por defecto, «Entreno a un equipo»** (antes «No, entreno por mi cuenta», resto de la pregunta
  antigua «¿Perteneces a un club?»): es quien llega casi siempre y el camino sin tarjeta. Antes
  salía marcado «Somos un club», desde 249 € con tarjeta. La demo sigue llevando la intención
  (v3.8.0): director/club → club, familia → familia.
- **Tipo de cuenta en filas** bajo «¿Cómo vas a usar la app?», con lo que cuesta cada una a la
  vista (Gratis · 30 días gratis · Gratis) en vez de tres tarjetas de 200 px con iconos que no
  decían nada (▦ ◇ ♥).
- **Botón fijo abajo** (sticky) con una línea que tranquiliza según el caso: «Gratis para siempre ·
  Sin tarjeta · Listo en 1 minuto», «30 días gratis · No se cobra hasta el día 31 · Cancela cuando
  quieras», «Gratis · El club confirma tu acceso»; con el PRO elegido en la demo, «Pago seguro con
  Stripe…». El error sale encima del botón.
- Logotipo más pequeño y sin la frase de la portada fuera de la portada; etiquetas de campo más
  discretas; ejemplo de nombre «Ej. Laura García» (antes «Emilio B.»).
- Categorías del equipo en rejilla de 3 y más bajas; lo que incluye el plan gratis en tres «✓».
- Planes de club en filas con el precio a la derecha y «El más elegido» en el Club M; el
  «30 días gratis» ya no se repite en cada tarjeta.
- Fuera un bloque muerto («Equipos de este club», con textos fijos en español) que nunca se
  enseñaba (`!isFree` dentro de `isFree`).
- La página del entrenador pasa de ~1.660 px a ~1.370 px y el botón está siempre a la vista.

## Efecto de pulsar en los botones (v3.9.7)
- «Estos botones les falta efecto css de pulsar botón porque no aparece nada y no sabe si se ha
  pulsado» (Edu, 30 nov 2026, captura de la biblioteca de Entrenamiento).
- index.css: todos los `button`, `[role=button]` y enlaces/etiquetas con forma de botón se hunden
  al 96 % y se oscurecen (`brightness(.88)`) mientras se pulsan, con transición de 80 ms; los de
  ancho completo solo al 98,5 %. Sin el resaltado gris de Android. Respeta «reducir movimiento».
- Los «+ Añadir» de la biblioteca de Entrenamiento dicen «✓ Añadido» en verde 1,5 s
  (`recienAnadido`).

## La pantalla en la que estás, al lado del equipo (v3.9.6)
- «Quiero que en la app justo al lado del equipo ponga la Categoría donde estás porque no se ve»
  (Edu, 30 nov 2026, captura de Inicio). Edu llama «categorías» a las pantallas de la app (ver
  v3.6.0), y en el móvil ningún rótulo decía en cuál estás: la barra de abajo es solo iconos. En
  la cabecera, al lado del nombre del equipo, va una píldora con el nombre de la pantalla
  («Infantil B · ENTRENAMIENTO»), con `navLabel(tab)`.

## Música en el clip de gol y clip más corto (v3.9.5)
- «Añade música y que dure menos el clip, la música es la que existe en alineación» (Edu, 30 nov
  2026): el clip de gol de /vivo/ dura 6 s (antes ~12 s en pantalla, animación de 9 s) y suena
  /musica/coachbase-intro.mp3 -la pista de los vídeos de Alineación- con fundido de entrada y de
  salida. Se descarga y decodifica una vez (Web Audio) tras el primer toque en la página: los
  navegadores no dejan sonar nada antes. Con «Sonido» apagado no suena; sin música cargada suena
  la bocina de antes. La música propia que alguien suba en Alineación vive en su móvil y no viaja.

## Nombres enteros en Modo partido y clip con escudo y minuto (v3.9.4)
- «No aparecen los nombres enteros de los rivales en modo partido»: el tope de dos renglones de
  v3.9.2 seguía cortando los nombres de la federación. Ahora van enteros, en los renglones que
  hagan falta, y la letra baja con la longitud (>14, >22 y >34 caracteres).
- «Que en el clip salga la foto del jugador, el minuto y el escudo del equipo»: el clip de gol de
  /vivo/ lleva arriba a la izquierda el escudo del equipo (en círculo blanco) y el minuto en
  grande; la foto de fondo y el dorsal a la derecha siguen.

## Clip de gol con la foto del goleador en la retransmisión (v3.9.3)
- «Si marco gol de un jugador, a las familias en la retransmisión se les carga el vídeo del
  jugador» (Edu, 30 nov 2026).
- El vídeo de presentación se genera en el móvil del entrenador (blob local) y no se sube a ningún
  sitio, así que no se puede mandar tal cual. Lo que llega es un **clip animado** con lo mismo: la
  foto del jugador (enlace firmado de Supabase, 7 días) con zum lento, el dorsal grande y
  «¡GOOOL!», el nombre y el marcador subiendo, ~9 s, en la capa de gol de /vivo/.
- Datos: cada gol nuestro lleva `foto` (solo https) y `dorsal`; el rival nunca. Interruptor en el
  panel de retransmitir «Clip de gol con la foto del goleador» (`vivo.fotos`, encendido por
  defecto) porque el enlace es público. Sin foto en el servidor sale el ¡GOOOL! de siempre.
- Pruebas en pruebas20 (40).

## Partido con la app cerrada, avisos de la retransmisión y nombres largos (v3.9.2)
- «El nombre del rival tiene que entrar y verse» (captura del Modo partido: «CDE CHAMARTI…»): los
  nombres del marcador van en hasta dos renglones (`line-clamp-2`) y con letra más pequeña a partir
  de 26 caracteres, en vez de cortarse con «…». La página pública /vivo/ ya los partía bien.
- «Si yo cierro la app, la app debe de verse en segundo plano en el móvil y poder entrar desde la
  notificación»: al salir de la app con el partido en marcha (reloj corriendo o empezado, sin
  final) se deja una notificación fija `cb-en-juego` (requireInteraction, silenciosa) con el
  marcador, si está en juego/parado/descanso y el minuto; al tocarla abre /?tab=partido (sw.js) y
  al volver a la app se quita. Necesita los avisos activados en ese móvil. Probado simulando
  `visibilitychange`.
- «…si eres una persona que ve la retransmisión puedes recibir una notificación de gol o gol en
  contra o de tarjeta o de cambio»: la retransmisión manda ahora también **tarjetas** (nuevo campo
  `tarjetas` en los datos: minuto, nombre, amarilla/roja/azul; la 2ª amarilla va como roja) y
  **cambios** («🔄 Cambio (40′) · Entra Leo B., sale Bruno S.»); el gol del rival se titula «Gol
  en contra · Rival». La página /vivo/ lista las tarjetas y el botón dice «Avisarme de goles,
  tarjetas y cambios». Pruebas en pruebas20.

## Interruptores de avisos y el menú de idioma (v3.9.1)
- «Haz un selector deslizable con los avisos de forma moderna» (Edu, 30 nov 2026): cada aviso de
  Mi cuenta → Qué avisos llegan lleva un interruptor deslizable (`Interruptor`, role="switch").
  · Automáticos y propios que te llegan: lo apagas **en tu móvil** (tabla Supabase
    `avisos_silenciados (usuario, tipo)`, migración 20261130130000 aplicada; `?res=avisos-silenciados`
    GET/POST). `avisarUsuarios` quita a quien lo tenga apagado si el aviso lleva `tipo`
    (conv, dia, parte, resumen, prop, propio-<id>).
  · Propios que creaste tú: el interruptor lo apaga **para todos** (como antes el botón).
  · Pruebas en pruebas31 (28).
- «Soluciona esto» (captura): el desplegable de idioma de la cabecera quedaba debajo de la barra
  de secciones fija y salía cortado. Ahora sale por portal a <body> (`position: fixed`, z 1000),
  colocado desde el botón.

## Qué avisos llegan y avisos propios por perfil (v3.9.0)
- «No veo los avisos ni una opción de añadir avisos por cada perfil, por ejemplo, Hacer
  convocatoria» (Edu, 30 nov 2026).
- Mi cuenta → **Qué avisos llegan** (`PanelAvisos` en App.jsx), para todos menos familia, jugador
  y Master:
  · los cinco automáticos (convocatoria pendiente, día de partido, parte de material, partes sin
    mandar, propuesta pendiente) con cuándo suenan y a qué perfiles van; «Te llega» marca los
    del que mira;
  · **avisos propios**: título, texto, perfiles (entrenador, segundo, delegado, director, club),
    cuándo (X días antes de cada partido o cada semana tal día) a una hora, y qué pestaña abre.
    Se apagan o se borran.
- Crean: el club y la dirección (para todo el club o la categoría en la que están) y el
  entrenador principal (solo su categoría). El resto los ve sin poder tocarlos.
- Tabla Supabase `avisos_propios` (migración 20261130120000, aplicada). Endpoint
  `?res=avisos-propios` (GET/POST/PATCH/DELETE). Los manda `revisarPropios` en
  netlify/lib/avisos.mts dentro de la pasada de avisos-reglas (cada 5 min): suenan a su hora y
  hasta tres horas después, una sola vez (clave `propio|id|…`). Los «antes del partido» añaden el
  partido al texto («El sábado a las 11:30: Chamartín – Rival FC.»).
- Pruebas: pruebas31 (23, solo Supabase).

## Los nombres de Alineación, otra vez (v3.8.2)
- «Los nombres no entran» (Edu, 30 nov 2026, captura de un móvil con fotos de verdad): con foto,
  dorsal y los cuatro botones (estado, convocado, capitán, ficha), al nombre le quedaban ~100 px y
  se partía letra a letra («Lorenz / o», «Besnar / d»). La demo no lo enseñaba: es de solo lectura
  (sin botones) y sin fotos.
- La fila ahora envuelve: el nombre pide `basis-[13rem]` y, si no caben él y los botones, los
  botones bajan a un segundo renglón alineados a la derecha. En pantallas anchas sigue en una línea.
- Probado con la edición activada a mano y fotos falsas (`PRUEBA-TEMPORAL`, quitado después).

## La Pizarra en el móvil (v3.8.1)
- «Ahora arregla la categoría pizarra» (Edu, 30 nov 2026). Se probó a mano en un Pixel 7 (en
  vertical y tumbado) y en escritorio: colocar sistemas, poner la alineación, arrastrar, dibujar,
  texto, pantalla completa, menús, exportar PNG y tema oscuro.
- **Pantalla completa con el móvil en vertical, rota.** Giraba el contenedor entero 90° por CSS
  para «ponerlo en horizontal»: el campo no cabía (527 px de ancho en una pantalla de 412: se veía
  menos de la mitad) y los desplegables, que se abren por portal fuera del contenedor, salían sin
  girar, cruzados sobre todo lo demás. Ya no se gira nada por CSS:
  · móvil en vertical: barra arriba y el campo de pie en todo lo que queda (391×611 en un Pixel 7);
  · móvil tumbado (alto < 560): el campo a la izquierda con todo el alto y la barra en una columna
    a la derecha cuyas filas se envuelven (`.wb-lateral` en index.css);
  · tableta y ordenador: barra arriba y el campo en el resto, medido.
  El hueco se mide con un ResizeObserver y el campo se ajusta entero («contain»).
- **El campo de pie ahora gira al otro lado**: el equipo propio abajo atacando hacia arriba, como
  en Alineación. Antes el once salía con el portero arriba. Cambian el `transform` del grupo
  (`translate(-y, x+w) rotate(-90)`), el giro que endereza los dorsales y la cuenta a mano de
  `toSvg` para navegadores sin DOMPoint. El PNG y el vídeo no cambian: se exportan apaisados
  quitando el giro.
- **Botones flotantes en su sitio.** La caja que manda es la del campo, no un `div` a todo el ancho:
  el ⛶ y el zoom quedaban montados a medias sobre la banda. En el móvil en vertical el zoom solo
  sale cuando ya se ha acercado con los dedos o con «Vista» (para volver al 100 %), arriba a la
  izquierda: abajo tapaba al portero y en la banda al extremo. Llevan colores fijos claros: con el
  tema claro el texto era casi negro sobre su fondo oscuro.
- **Colores**: el blanco era un círculo blanco sin borde sobre la tarjeta blanca y el elegido se
  marcaba con un borde blanco: no se veía ni el color ni cuál estaba puesto. Ahora todos llevan
  borde y el elegido un anillo del color de la app. Los botones de grosor pintan la raya sobre el
  verde del campo (blanca sobre gris no se veía).
- En el móvil, bajo la barra, el nombre de la herramienta puesta («✋ Mover»): la barra es solo
  iconos y «〰», «⊓» o «№» no dicen nada solos.
- Traducidos «Plantilla», «Pantalla completa», «Sin resultados» y «Grosor».

## Revisión de conversión y de código (v3.8.0)
- «Revisa la app a nivel CRO y de código para encontrar fallos y solucionarlo» (Edu, 29 nov 2026).
- Cómo se revisó: un robot entra en la demo con **los siete roles** y abre **todas** las pantallas
  de cada uno a 390px, apuntando errores de consola y desbordes; se recorrió el embudo entero
  (portada → demo → crear cuenta → Premium → registro) mirando capturas; y se pasó ESLint con
  reglas de fallos (variables sin definir, claves repetidas, hooks, expresiones constantes…).
- **La demo perdía la intención de compra.** Todas sus salidas —«Crear mi cuenta», «Elegir» el
  PRO de 9,99 € y «Contratar» un plan de club— caían en el registro con «Somos un club» y el Club M
  marcados: quien elegía el PRO de entrenador se encontraba planes de 249 € con tarjeta, y quien
  elegía el Club S, el M. Ahora `salirDemoARegistro(intencion)` lleva el tipo de cuenta (por el
  rol que probaba: club/director → club; familia/jugador → familia; el resto → por su cuenta) y
  el plan. Con un PRO elegido, el registro lo dice («Plan elegido: PRO Temporada · 79 € al año»),
  el botón pasa a «Crear cuenta y continuar al pago» y al entrar se le manda a Stripe con ese plan
  (`cb_checkout_pendiente`, como ya hacía el club). «Prefiero empezar gratis» lo quita.
- **Contraseña de 1 carácter.** El registro no miraba la longitud ni en la app ni en el servidor
  (cambiarla o elegir una nueva sí exigían 6). Ahora la app lo dice antes de enviar, el campo
  avisa «Mínimo 6 caracteres» desde el principio, y `register` responde `pass_corta` (prueba en
  pruebas6).
- **Autorrelleno.** Los campos de acceso y registro no llevaban `autocomplete`: el móvil no
  ofrecía el nombre ni el correo guardados, y el gestor de contraseñas no casaba usuario y clave.
  Acceso: `username` + `current-password`; registro: `name`, `email`, `new-password`.
- **Ejercicios se salía 38px de lado** en móvil: la rejilla de una sola columna se estiraba hasta
  lo que medía su contenido. `grid-cols-1` + `min-w-0`. `herramientas/medir-ancho.cjs` no lo veía
  porque solo pasaba por seis pantallas: ahora recorre las veinte del entrenador (comprobado que
  con el código viejo marca Ejercicios en los tres anchos).
- **Textos en español fijo** en la portada y el registro, salieran en el idioma que salieran:
  «viajan cifrados», «Política de privacidad», «Modo claro/oscuro» y los cuatro errores del
  registro (sin invitación, club ocupado, falta el club, fallo genérico). Pasan por `t()` en los
  cinco idiomas.
- **Clave repetida en la sesión.** `setSession` llevaba `userId` dos veces y la segunda (sin
  `|| ""`) pisaba a la primera: sin respuesta del servidor quedaba `undefined`.
- **Vista previa al compartir.** `index.html` no tenía etiquetas Open Graph: el enlace de la app
  salía en WhatsApp como una dirección pelada. Ahora título, texto e icono.
- Visto y **no tocado**, pendiente de que Edu decida: el código «ilimitado» de Premium da 100 % para siempre y
  está escrito en `stripe.mts`, que es público en GitHub. Si se quiere cerrar, que el código
  salga de una variable de entorno de Netlify.
- Total 704 ✓ / 811 ✓.

## El rival, en la imagen, el texto y el vídeo del once (v3.7.0)
- «En el vídeo y envío de alineación, importante añadir el rival; el rival se puede seleccionar
  pero importante que venga predeterminado por el calendario aunque sea editable» (Edu, 19 nov
  2026).
- La alineación que se comparte decía el club, el equipo y el sistema, pero **no contra quién se
  juega**, que es lo primero que mira quien la recibe. Ahora sale en los tres sitios: la cabecera
  de la imagen («Infantil B · 4-3-3 · vs C.D. RUPE SAHAGUN "A"»), el texto de WhatsApp (una línea
  «⚽ vs …» debajo del título) y la **portada del vídeo**, que es el fotograma que WhatsApp
  enseña como miniatura.
- **Viene puesto del calendario** -el rival de la próxima jornada- y se puede cambiar: el
  desplegable lista los rivales de la liga y «Otro rival» abre un campo libre, igual que en
  Convocatoria. En cuanto se toca, manda lo elegido, y aparece un «↺ Del calendario» para
  volver.
- `lnRival` vale `null` mientras no se toque, y eso significa «el del calendario»: así, al pasar
  la jornada, el rival se actualiza solo. **No se guarda** a propósito: un rival escrito hace
  tres semanas sería peor que el que dice el calendario.
- En el vídeo, el sistema **baja 24px cuando hay rival**: a su altura de siempre, el «4-3-3» en
  60px se montaba encima del nombre. Se vio sacando una foto al lienzo del vídeo mientras
  grababa (no está en el DOM: hay que engancharse a `document.createElement`).
- Comprobado de verdad, no leyendo el código: la imagen generada se interceptó al compartir y se
  miró; el texto de WhatsApp se leyó del enlace `wa.me`; y la portada del vídeo se capturó del
  lienzo durante la grabación.

## Botones en escalera: Inicio, los partidos y el resumen de entreno (v3.6.2)
- «Ordena los botones de la home para que queden ordenados en móvil. De paso revisa el orden del
  resto de botones de la app» (Edu, 19 nov 2026, con captura).
- **Inicio**: los cuatro botones de antes de un partido —convocatoria, alineación, entrenamiento,
  iniciar partido— iban en una fila que se envolvía, así que cada uno medía lo que medía su
  palabra y en un móvil caían uno por línea con anchos distintos: una escalera. Pasan a rejilla
  de dos: cuatro botones, 2×2, todos del mismo ancho. De tableta para arriba caben en fila y se
  quedan como estaban. Además el texto baja a `text-xs` en el móvil: a `text-sm`,
  «Convocatoria» no cabía junto a su icono y el icono se iba a un renglón propio, así que un
  botón tenía el icono arriba y el de al lado en línea.
- **El resto se revisó con una sonda**, no a ojo: un script recorre diez pantallas a 390px
  buscando filas de botones hermanos que caigan en más de una línea con anchos distintos de más
  de 12px. Encontró tres sitios (y la barra de secciones y las filas de icono, descartadas por
  la propia sonda).
- **Estadísticas · partido a partido**: siete botones con el nombre del rival, de 152 a 228px,
  en seis líneas. A rejilla de dos; el nombre largo se recorta.
- **Entrenamiento · resumen**: «Copiar resumen» y «Abrir WhatsApp» partían su texto en dos
  renglones y «Descargar Word» se iba sola a la línea de abajo, más baja que las otras. Las tres
  una debajo de otra en el móvil, en fila de tres de tableta para arriba.
- **Lo que NO se tocó**: en Disciplina, «Entrenamiento / Partido» van detrás del campo de fecha y
  tienen el ancho de su palabra. Es un selector de dos, no una fila de acciones: igualarlos
  obligaría a estirarlos y quedaría peor.
- Comprobado a 360 y 390px, con y sin permiso para iniciar partido (en la demo no sale, así que
  con los cuatro botones hay que mirarlo a propósito): todos del mismo ancho, dos por fila, y la
  sonda ya no encuentra ninguna escalera.

## La barra de secciones, fuera de Inicio (v3.6.1)
- «Pero de subcategorías de la categoría, no de lo principal, para eso está el menú» (Edu, 18
  nov 2026), nada más publicar la v3.6.0.
- La barra hace lo que pedía en todas las pantallas menos en una: **Inicio**. Es la portada, y
  sus tarjetas no son apartados de una pantalla, son atajos a OTRAS pantallas —«Accesos
  rápidos», «Mis categorías», «Alertas»—, así que ahí la barra se leía como un segundo menú
  repetido. Fuera de Inicio.
- Donde sí sirve es dentro de un apartado, para moverse entre sus partes: Estadísticas (ocho),
  Calendario (tres), Convocatoria (dos)… Eso se queda como estaba.

## Una barra de secciones en todas las pantallas (v3.6.0)
- «Desde cada categoría añade clústers fijos para ir rápidamente sin hacer scroll, los clústers
  se pueden ocultar» (Edu, 18 nov 2026). Elegido con él: barra fija arriba, no apartados
  plegables en todas las pantallas.
- Cada pantalla es una pila de tarjetas y en un móvil llegar a la última son cuatro o cinco
  pantallazos. Ahora, pegada debajo de la cabecera, hay una fila con el título de cada tarjeta:
  se toca y se salta. En Estadísticas son ocho; en Inicio, siete.
- **No hay ninguna lista que mantener.** La barra LEE lo que hay pintado: cada `Card` marca su
  título con `data-sec` y la barra los recoge en el orden en que están. Una tarjeta nueva
  aparece sola, y una que se esconde -por permisos, por un filtro, por una sección cerrada-
  desaparece. Por eso vigila el contenedor con un `MutationObserver`, y **solo cambia su estado
  si la lista es de verdad distinta**: si no, su propio repintado volvería a disparar al
  observador y entraría en bucle.
- Al saltar, el título no queda tapado: cada tarjeta lleva `scrollMarginTop` con la altura de la
  cabecera (`--cb-header`) más la de la barra. Medido: el título queda 11px por debajo.
- **Se puede ocultar** y se recuerda (`cb_secbar`). Oculta deja una pastilla «≡ Secciones» para
  traerla de vuelta: esconderla del todo sería no poder volver.
- Con una sola tarjeta no sale: no hay a dónde ir.
- Los títulos se recortan a 7,5rem. Enteros, «Balance de la temporada» se comía media barra y se
  veía un chip y medio; recortados entran tres de un vistazo y el resto se desliza. Se probó en
  minúsculas, que caben más letras, pero salían menos chips y seis seguían recortados.
- Comprobado a 360 y 412px en Jugadores, Alineación, Convocatoria, Calendario, Entrenamiento,
  Disciplina y Asistencia: sale en todas, salta donde debe, se oculta, se recuerda al recargar y
  ninguna se sale de ancho.

## Convocatoria: posibles descartes, con los expulsados (v3.5.0)
- «Para la convocatoria, posibles desconvocados los que falten al entreno y los que no fueron al
  partido anterior y los expulsados claro» (Edu, 18 nov 2026).
- Dos de las tres señales ya estaban —desde v2.98.0— pero **repartidas debajo de diecinueve
  nombres**: para verlas había que recorrer la lista entera acordándose de lo que decía cada
  una. Ahora van juntas y arriba, que es donde se decide: **«Posibles descartes (n)»** con el
  nombre, el motivo y un ✕ para dejarlo fuera de un toque.
- **La que faltaba: los expulsados.** Sale del acta del último partido —roja directa o doble
  amarilla, que en los dos casos se pierde el siguiente—, y es la única de las tres que no se
  discute. Se mira SOLO el último partido con acta, ordenado por fecha y sin fiarse del orden
  del histórico: una roja de hace tres jornadas ya está cumplida.
- La app **no desconvoca a nadie sola**: enseña a quién mirar y el toque lo da el entrenador. Un
  chaval que faltó a un entreno puede ir igual, y eso no lo decide un programa. El texto de la
  tarjeta lo dice con todas sus letras.
- El lesionado y el sancionado no entran en la lista: esos no hay que mirarlos, ya no son
  convocables (v3.2.x). Y quien ya está fuera sale en gris con «ya está fuera», sin ✕: la
  tarjeta informa, no le vuelve a meter.
- El nombre va en su renglón y los motivos debajo. Puestos en la misma línea, dos motivos se
  comían el nombre: a 360px quedaba «1…» donde tenía que poner «12 Leo Bermúdez».
- La demo no tenía ni una expulsión, así que el aviso nuevo no se podía ver donde hay que verlo:
  el último partido lleva ahora una roja.
- Pruebas: pruebas29 sube a 58 (+14): que el último partido es el de la fecha más reciente y no
  el primero de la lista, que una expulsión de hace dos jornadas no cuenta, y el orden de las
  tres razones. Total 702 ✓ / 809 ✓.

## Estadísticas a mano: el calendario cuenta y los ajustes por jugador (v3.4.0)
- «Yo puedo editar las estadísticas manualmente» (Edu, 17 nov 2026). La respuesta era que no:
  los números solo entraban por Modo partido. Elegido con él: que cuenten los resultados del
  calendario y poder ajustar los totales de un jugador.
- **El calendario cuenta para el balance.** Un partido jugado sin la app, con el resultado
  escrito en el calendario, entra en jugados / G-E-P / goles aunque no se sepa quién jugó, y la
  tarjeta lo dice («incluye {n} del calendario, sin ficha de jugadores»). Antes el balance de
  Estadísticas podía no cuadrar con la clasificación de Liga.
- **No contar dos veces** fue lo difícil. Primero se descarta por el enlace `partido` del acta
  y **además por fecha**: un partido llevado con la app pero sin enlazar a su jornada -un
  amistoso apuntado a mano- no tiene `partido`, y su resultado también está en el calendario.
  Se vio en la demo: el balance saltó a 11 partidos cuando son 8, porque los tres amistosos se
  contaban por duplicado. Dos partidos el mismo día casi no pasan en fútbol base y quedarse
  corto es mejor que inflar.
- **Ajustes a mano por jugador**: minutos, goles y asistencias que se **SUMAN** a lo que digan
  las actas, no las sustituyen. Es la diferencia importante: si ese partido acaba registrándose
  de verdad, lo nuevo se añade en vez de quedarse congelado en un número puesto a dedo. Quien
  lleva datos a mano sale con un asterisco en la tabla, y debajo «* {n} con datos a mano», para
  que nadie confunda lo medido con lo escrito.
- Un jugador con ajuste pero sin ningún partido con acta **entra igual en la tabla**: si todos
  sus partidos se jugaron sin la app, no estar sería decir que no jugó.
- Se guarda al salir del campo (no en cada tecla) y en el momento, no al pulsar «Guardar
  plantilla»: quien escribe en Estadísticas no tiene por qué saber que hay que confirmar en otra
  pantalla. Un ajuste a cero borra el dato en vez de guardar `{"minutos":0,…}`.
- No se le enseña al **segundo entrenador**: él propone cambios de plantilla, no los escribe, y
  un número puesto aquí no tendría por dónde pasar por esa aprobación.
- Columna nueva `jugadores.ajustes` (texto JSON), solo en Supabase, como `Apoyo`. Migración
  `20261118120000_jugadores_ajustes.sql`, ya aplicada.
- Pruebas: pruebas30 sube a 59 (+23). Entre ellas, que el ajuste se suma y no sustituye, que un
  ajuste roto o negativo no rompe nada, y los dos casos de doble cuenta del calendario.
  Total 688 ✓ / 795 ✓.

## Estadísticas: filtro de asistencia y el once, al final (v3.3.1)
- Las dos decisiones que quedaban de la revisión de v3.3.0, contestadas por Edu (17 nov 2026).
- **«Deja un filtro para elegir»**: la tarjeta de asistencia enseñaba solo la punta de arriba, y
  con media plantilla al 100% eso no es un ranking, son los seis primeros dorsales. Ahora lleva
  **Mayor / Menor**, se recuerda entre visitas (`cb_statt_<equipo>`) y con «Menor» sale lo
  accionable: Leo 80%, Adrián 80%, Rubén 80%… El título se queda fijo -«Asistencia a
  entrenamientos»- porque «Menor asistencia a entrenamientos» no cabe en la cabecera y se
  cortaba a media palabra; cuál de las dos puntas se mira ya lo dice el botón marcado. Se quita
  la clave `st.topAtt`, que se queda sin usar.
- **El once, al final**: «El once por línea» y «El once por demarcación» no son estadísticas,
  son una foto del once que hay puesto hoy, y abrían la pantalla. Bajan al fondo. El orden pasa
  a ser: balance → partido a partido → la temporada → la plantilla de hoy (disponibilidad,
  asistencia, minutos) → el dibujo del once. Al entrar se ve cómo va el equipo, no cómo está
  dibujado el once de esta tarde.
- Comprobado en el navegador: el filtro cambia la lista y el orden de las tarjetas es el nuevo;
  la elección sigue puesta después de recargar.

## Estadísticas: los minutos que nadie contaba (v3.3.0)
- «Revisa la categoría estadísticas de la app» (Edu, 17 nov 2026). Lo que apareció al mirarla:
- **Los minutos eran siempre 0 en un equipo de verdad.** La pantalla leía el campo `Minutos` de
  la ficha del jugador, y ese campo **no lo escribe nadie**: se lee de Airtable, se vuelve a
  guardar tal cual y nunca se suma. La tarjeta «menor participación» eran seis jugadores a cero
  ordenados por dorsal, y lo mismo en Inicio y en la ficha del jugador. La demo lo tapaba porque
  se inventa los minutos al arrancar, así que de puertas afuera parecía que funcionaba.
  Los minutos de verdad llevaban ahí desde siempre, un nivel más abajo: en
  `historial[].jugadores[].minutos`, que es lo que ya miraba el jugador en SU ficha. Ahora los
  tres sitios los cuentan de ahí (`src/estadisticas.js`).
- **Las asistencias de gol tampoco salían.** El acta guarda el dorsal de quien dio cada pase
  -se añadió para la ficha del jugador- pero la tabla de la temporada no lo miraba. Columna
  nueva, contada por dorsal **dentro de cada partido**: así una asistencia va a quien la dio
  aunque haya cambiado de dorsal en enero.
- **Balance de la temporada**: jugados, ganados, empatados, perdidos, goles a favor y en contra.
  Es lo primero que mira cualquier entrenador y había que sumarlo a mano de los botones de abajo.
- **El sancionado no salía en «disponibilidad»**: tres barras para cuatro estados, así que no
  estaba en ninguna y las cuentas no cuadraban con la plantilla. Cuarta barra.
- Se busca al jugador por su `rec` de Airtable y no por el dorsal ni por el id del dispositivo:
  el id es su puesto en la lista de ESTE móvil y el dorsal puede cambiar a mitad de temporada
  -y el 10 del partido pasado puede ser otro-. El dorsal se deja solo como red de seguridad.
- `jugToAir` **deja de escribir `Minutos`**, igual que ya hacía con `Posición`: la app no lo
  calcula, y volver a guardar un 0 encima borraría lo que alguien hubiera escrito a mano.
- Las dos tablas caben ya en un móvil: nombre abreviado («#9 Diego Q.»), números estrechos y las
  dos columnas que menos se miran -convocado y tarjetas- solo de tableta para arriba. Medido:
  294px de tabla en 294 de hueco a 360px, sin arrastrar de lado.
- La demo no tenía ni un pase de gol: la columna de asistencias salía vacía justo donde hay que
  verla. Los goles de la demo llevan ahora quién dio el pase (no todos: hay goles que no los da
  nadie).
- **Un susto por el camino**: calcular los minutos en el cuerpo del componente dejó la app en
  blanco, porque `historial` se declara bastante más abajo (ReferenceError por TDZ). `vite build`
  no lo ve y pruebas27 tampoco, porque solo arranca hasta la pantalla de acceso: el componente
  grande no llega a pintarse. Lo cazó la prueba de navegador. Por eso son funciones y no
  constantes.
- Pruebas: **`pruebas/pruebas30.mjs`** (36 comprobaciones). Entre ellas, que los minutos NO
  dependen del campo de la ficha, que un cambio de dorsal no le atribuye a nadie lo del
  compañero, y que quien se fue del equipo sigue en la tabla de la temporada: jugó lo que jugó.
  Total 665 ✓ / 772 ✓.

## Los nombres se montaban encima de los botones (v3.2.2)
- «Se mezcla palabras» (Edu, 17 nov 2026), con una captura del equipo de verdad: en la lista de
  Alineación, «Ibere **Bombonato**» y «Deyan **Collin**» se pintaban ENCIMA del botón de estado.
- Dos causas juntas. La primera: el nombre va en una columna flexible con `min-w-0`, y un
  apellido largo es una sola palabra que no se puede partir, así que no se recortaba ni se
  partía —se salía—. Con `break-words` se parte y se lee entero. Es el caso que en la demo no
  aparecía: ahí los apellidos son cortos.
- La segunda: el botón de estado añadido en v3.2.0 es el **cuarto** de la fila, y entre los
  cuatro dejaban al nombre unos 130px. Los botones pasan a 28px por debajo de 380px de pantalla
  (siguen en 32 a partir de ahí) y el hueco entre ellos baja de 8 a 6px: unos 24px más para el
  nombre justo donde hacía falta.
- Comprobado metiendo nombres largos de verdad en las ocho filas a 360, 390 y 412px: el más
  invasivo se queda a 6px del primer botón, y una palabra imposible («Bombonatoooo») se parte en
  dos renglones en vez de salirse.

## El sancionado tampoco se convoca (v3.2.1)
- «El sancionado tampoco se puede convocar» (Edu, 17 nov 2026), corrigiendo lo que había decidido
  yo horas antes: que un sancionado pudiera viajar con el equipo aunque no jugara. No: si no
  puede jugar, no se convoca.
- `ESTADOS_NO_CONVOCABLES` empareja cada estado que cierra la puerta con su motivo de descarte
  (`lesionado`→`lesion`, `sancionado`→`sancion`), y de ahí salen las dos cosas: quién no se puede
  convocar y qué motivo se le pone al sacarlo. La duda se queda fuera de esa lista a propósito.
- En Convocatoria la fila dice ahora de qué se trata —«⛑ Lesionado · no convocable» o «⛔
  Sancionado · no convocable»— en vez de dar por hecho que es una lesión.
- Al quitar el motivo que puso la app hace falta saber **de qué estado venía**: un entrenador
  puede haber escrito «sanción» como motivo de descarte de alguien que en su ficha no está
  sancionado, y cambiarle el estado no puede llevarse por delante lo que él decidió. Por eso
  `trasCambiarEstado` recibe también el estado anterior, y hay una prueba justo de ese caso.
- Pruebas: pruebas29 sube a 44 (+5). Total 629 ✓ / 736 ✓.
- Comprobado en el navegador: marcar «sancionado» a un suplente convocado baja el contador de
  convocados y le pone «Descartado · sanción», y en Convocatoria su fila sale con ⛔ y no responde.

## Un lesionado no se convoca, y el estado se toca desde las tres pantallas (v3.2.0)
- «Si hay un jugador lesionado no es convocable y se puede cambiar desde jugadores y desde
  alineación» (Edu, 17 nov 2026).
- **No convocable**: en Convocatoria, el que está lesionado sale con ⛑ en vez del círculo, con
  «Lesionado · no convocable» en rojo, y su fila no responde. Se le puede QUITAR de una
  convocatoria ya hecha —por si se lesionó después de publicarla— pero no meter: para contar con
  él hay que decir antes que está recuperado. (En v3.2.1 el sancionado pasó a ser lo mismo; la
  duda sigue convocándose, que eso se decide el sábado.)
- Al marcar a alguien lesionado **sale de la convocatoria en el acto** y su motivo de descarte
  pasa a ser la lesión; al recuperarse se le quita ese motivo, pero no vuelve solo a la lista:
  eso lo decide el entrenador. La regla vive en `src/convocatoria.js` (`noConvocable`,
  `trasCambiarEstado`) y se prueba allí.
- **El estado, desde Alineación**: cada jugador de la lista lleva ahora un botón con su punto de
  color que abre los cuatro estados (disponible · duda · lesionado · sancionado), igual que el
  botón de convocatoria de al lado. Es montando el once cuando uno se entera de que el lateral
  está tocado. El punto suelto que había bajo el nombre desaparece cuando se puede editar: con
  los dos se veía dos veces lo mismo y la fila se quedaba sin sitio para el nombre.
- **Una sola forma de cambiarlo.** Antes cada pantalla hacía una cosa: la tabla de Jugadores solo
  cambiaba el estado EN EL MÓVIL —había que acordarse de «Guardar plantilla»— y Lesiones guardaba
  en la nube y apuntaba el historial. Ahora las tres pasan por `ponerEstadoJugador`: se guarda,
  queda apuntado y la convocatoria se entera, se toque desde donde se toque. El historial de
  lesiones sigue recogiendo solo lo que es una lesión —entrar y salir—, así que pasar por «duda»
  o «sancionado» no ensucia el parte médico. El nombre del estado que se escribe en Airtable sale
  de un único sitio (`estadoAAirtable`): si no coincidiera, guardar la plantilla desharía lo que
  acabara de marcar el entrenador.
- El segundo entrenador no cambia el estado: lo propone, como con el resto de la plantilla. Antes
  en Lesiones sí lo cambiaba y ahora sale un aviso («enviado al entrenador principal») para que
  no parezca que la casilla está rota.
- De paso, el estado ya sale traducido en la tabla de Jugadores: estaba puesto a pelo en
  castellano en los cinco idiomas.
- Pruebas: pruebas29 sube a 39 (+15). Total 624 ✓ / 731 ✓.
- Comprobado en el navegador a 360 y 390px: el menú de estado con los cuatro, marcar lesionado a
  un suplente convocado lo pasa a «no convocados» con «Descartado · lesión» y baja el contador de
  convocados, y en Convocatoria su fila queda apagada y no responde al tocarla.

## La tarjeta de Alineación, dividida en cinco secciones (v3.1.0)
- «Divídelo en elegir estructura, estructura ataque, defensa etc» (Edu, 17 nov 2026). Entre el
  título y el campo estaba TODO a la vez: los sistemas, las favoritas, el once de cada partido,
  compartir, el vídeo y la música. En un móvil eso eran dos pantallas de botones antes de ver una
  sola ficha. Elegido con él: toda la tarjeta plegable, no solo las tres pestañas de arriba.
- Cinco títulos, se abre uno: **Elegir estructura · Estructura de ataque · Estructura de defensa ·
  Favoritas y partido · Compartir y vídeo**. Al entrar no hay ninguna abierta: títulos y campo
  justo debajo (medido: 310px de controles por encima del campo, a 360, 390 y 412px).
- `abrirSeccion` cierra la anterior y **pone en el campo lo que toca**: ataque y defensa abren su
  balón parado, elegir estructura y favoritas devuelven el once -las favoritas y el once de cada
  partido son del once, no de la jugada-, y cerrar una de balón parado también vuelve al once.
  La excepción a propósito es **Compartir**, que no toca el campo: si no, no habría forma de
  mandar el córner que se acaba de preparar.
- El título lleva a la derecha lo que hay dentro sin abrirlo: el sistema puesto («4-3-3») y, en
  las dos de balón parado, la jugada («Córner»). Sustituye a las dos filas de pestañas de antes
  (EL ONCE / A FAVOR / EN CONTRA y córner / falta / penalti), que eran siete botones.
- El aviso de cómo se mueven las fichas se queda FUERA de las secciones, pegado al campo: explica
  lo que hay justo debajo.
- «Favoritas y partido» solo sale a quien puede editar la alineación (el delegado también: lleva
  el acta y hace los cambios). En la demo, que es de solo lectura, se ven cuatro secciones.
- Comprobado en el navegador a 360/390/412px con entrenador, delegado y segundo entrenador: una
  sola sección abierta cada vez, el campo cambia con ella, cerrar «defensa» devuelve el once,
  «compartir» mantiene el balón parado, el panel de misiones sigue abriéndose al tocar una ficha
  y ninguna pantalla se sale de ancho. Total 609 ✓ / 716 ✓.

## Los sistemas por grupos y el tablero de balón parado, ampliado (v3.0.0)
- Dos cosas pedidas por Edu el 16 nov 2026, las dos de la pantalla de Alineación.
- **Los sistemas, agrupados** («que no aparezcan todas las estructuras de alineación 4-4-2, 433
  etc y que sea una categoría que al pulsar aparezca»): los doce sistemas ocupaban tres filas
  enteras antes de llegar al campo. Ahora se ve **una sola fila de grupos** -«3 atrás», «4
  atrás», «5 atrás», «Otro»- y al pulsar uno se abren los suyos; se elige, se aplica y el grupo
  se cierra solo. El grupo que contiene el sistema puesto va marcado, para no tener que abrirlos
  todos buscando cuál es, y «Otro» es el que abre el campo de escribir uno a mano.
  `gruposDeSistemas` reparte la lista por el primer número, así que vale igual para fútbol 11 y
  para fútbol 7 sin listas aparte.
- **El balón parado, en grande** («en las abps quita la imagen de los chicos deja el número solo
  y amplía la imagen de la portería y del área»):
  - **Las fichas, solo el dorsal.** Once caras de carné a 44px apiladas en el área no se
    distinguen; lo que hace falta leer de un vistazo es el número. `PitchToken` recibe `sinFoto`
    y pinta el dorsal grande y centrado. El cartel de debajo deja de repetirlo y se queda con el
    nombre, que así cabe entero. La imagen que se comparte va igual, y de paso ya no espera a
    descargar once fotos ni puede salir un canvas «manchado».
  - **La portería y las áreas, un 46% más grandes**, y sin tocar ni una coordenada. Lo que se
    estira es el DIBUJO: el tablero pasa de 400×340 a 400×420 y esas 80 unidades nuevas se las
    queda entera la mitad de delante (del fondo al borde del área, 254 en vez de 174). Como el
    ancho no cambia, una unidad mide en pantalla lo mismo que antes: **la mitad de atrás se
    queda exactamente igual** y nadie pierde sitio. La portería, además, pasa a tener el ancho
    exacto que `zonaAbp` llama «portería» (del 40% al 60%) y se le dibuja el fondo de la red:
    era una raya de 14 unidades.
  - Una ficha se sigue guardando **en la misma profundidad de campo que antes** (0% el fondo de
    la portería, 51,2% el borde del área), así que lo ya guardado en la nube vale tal cual, la
    vista 3D sigue a escala y `zonaAbp` sigue diciendo lo mismo. `yAbp` es la que pinta e
    `yAbpInv` la que lee el dedo al arrastrar, y por eso el arco del área y las esquinas pasan
    a ser elipses: un círculo del campo ya no es un círculo en el dibujo.
- Pruebas: pruebas28 sube a 93 (+13: que `yAbp`/`yAbpInv` son exactamente la una inversa de la
  otra, que el estirón no junta a NINGUNA pareja de fichas en ninguna de las seis colocaciones y
  que la regla del dedo se mide ya sobre el tablero pintado). Total 609 ✓ / 716 ✓.
- Comprobado en el navegador a 390px: la fila de grupos sola al entrar, un grupo que se abre y se
  cierra al elegir, «Otro» con su campo; y en el balón parado, las once fichas con el dorsal,
  el tablero en 400/420 con la portería en 160,4,80×33,7 y el área en 46,37.7,308×216,3, y una
  ficha arrastrada al punto de penalti que cae clavada en el 36,8% de profundidad.

## La ficha elegida se veía como un hueco vacío (v2.99.1)
- «Si cojo a un titular aparece como suplente» (Edu, 16 nov 2026). No se caía del once: es que al
  elegirla **la ficha se apagaba**. `PitchToken` escondía la foto al seleccionar y pintaba el
  fondo con el color de acento y el dorsal en `#141414` fijo. Con el tema claro ese acento es
  NEGRO: negro sobre negro, **contraste 1,14:1**. Quedaba un círculo oscuro sin cara ni número,
  igual que un puesto vacío.
- Arreglado: el dorsal va en `C.sobre` -el color pensado para ir encima del acento, blanco sobre
  negro en claro y negro sobre blanco en oscuro, **21:1 en los dos**-, la foto se queda también
  al elegirla, y lo que señala que está elegida es un aro alrededor, que se ve haya foto o no.
- El mismo fallo estaba en **otros nueve botones** que pintan `#141414` sobre un fondo de acento
  (la pizarra, las vistas del campo, el formato de la convocatoria, elegir equipo…): todos pasan
  a `C.sobre`. Se veían bien en oscuro y eran ilegibles en claro, que es por lo que había pasado
  desapercibido. Quedan los `#141414` que van sobre colores fijos (el amarillo de los avisos) y
  los dos cálculos de tinta por luminancia, que ya hacen lo correcto.

## Alineación al estilo PES y la misión de cada puesto en el balón parado (v2.99.0)
- Pedido por Edu (16 nov 2026): elegir jugadores y su posición más fácil, «parecido al Pro
  Evolution 6», y que esa posición tenga una misión en los balones parados. Elegido con él:
  cambiar el manejo (no rehacer la pantalla entera) y misiones de una lista corta más una nota.
- **Se cambian de sitio, como en los juegos**: antes, poner a alguien en un puesto que ya ocupaba
  otro dejaba al primero fuera del once, y mover a un lateral al otro costado eran cuatro toques
  y un hueco por el camino. Ahora `asignarJugadorAPuesto` **intercambia** cuando el que entra ya
  estaba en el once, y tocar dos fichas del campo las cambia de sitio (`intercambiarPuestos`).
  Desde el banquillo se mantiene lo de siempre: entra uno y sale el otro, que es lo que se quiere.
- **Color por línea** (`COLOR_LINEA`): amarillo el portero, azul la defensa, verde el centro del
  campo, rojo el ataque. En el borde de la ficha y como punto en la lista, para poder cruzar lista
  y campo sin leer nombres. Son tonos medios a propósito: la app es blanca o negra según el tema y
  tienen que verse en las dos. El borde sigue avisando primero de lo urgente -elegido, no
  convocado, lesionado- y solo cae al color de línea cuando no hay nada que avisar.
- **La misión de cada puesto**: tocas una ficha preparando un balón parado y eliges de una lista
  corta -primer palo, segundo palo, punto de penalti, al rechace, saca, bloquea al portero, saque
  en corto, se queda a la contra; defendiendo: zona, marca al hombre, barrera, al balón…; el
  penalti tiene la suya- más una nota de hasta 60 caracteres. Las listas van **por lado**, no por
  jugada: «barrera» no pinta nada en un córner a favor.
- Preparando un balón parado el segundo toque **no** cambia a nadie de sitio: ahí el once ya está
  hecho y lo que se hace todo el rato es ir ficha por ficha. El cambio de sitio es cosa del once.
- Dónde se ve: un punto en la ficha de quien ya tiene misión, la lista entera debajo del campo
  (y tocando una línea se salta a esa ficha), detrás de cada nombre en el mensaje de WhatsApp, y
  **en la ficha del jugador**: «Tú vas al frontal del área · ◎ Tu misión: Al rechace».
- Las misiones viajan **dentro de la colocación guardada** (`mis: { puesto: { m, n } }`), que es
  lo que lee el jugador. `misionesLimpias` las cruza con la situación y con el sistema de ahora:
  una misión que no es de esa jugada, o un puesto que ya no existe, se descartan en vez de
  pintarse como una clave suelta.
- Servidor: `?res=abp-corners` gana un tope de 200 kB. Con todo lleno el documento no pasa de unos
  40 kB, así que por encima de eso no es una colocación.
- Quien solo puede mirar -el delegado, la demo- también puede tocar una ficha para LEER su
  misión: el toque se registra siempre y lo que queda fuera es mover y cambiar de sitio. Antes
  `onSlotDown` salía antes de tiempo sin permiso de edición y el panel no se abría nunca.
- Pruebas: pruebas28 sube a 80 (+21: las listas por lado, el penalti con la suya, lo que se guarda
  y lo que se descarta, la nota recortada) y pruebas13 a 22 (+3: el tope y que las misiones van y
  vuelven). Total 596 ✓ / 703 ✓.

## Convocatoria: quién faltó esta semana y quién se quedó fuera del partido anterior (v2.98.0)
- Pedido por Edu (16 nov 2026): «para hacer la convocatoria es importante que aparezcan los niños
  que no han asistido durante la semana y el partido anterior si estaba descartado o de viaje».
- **Dónde**: en la lista de la pantalla de Convocatoria, debajo de cada nombre. Antes el nombre
  ocupaba un solo renglón y no había sitio; ahora el dorsal y el nombre van arriba y los avisos
  debajo en pequeño.
- **Faltas de la semana**: «⚠ Faltó a 2 de 2 esta semana · Lesión». Cuenta los días con lista
  pasada de los últimos 7 (hoy incluido). Dos reglas que importan: un día que nadie abrió no es
  falta de nadie **y no cuenta como denominador**, y un jugador sin marca ese día tampoco falta
  -es que a él no le pasaron lista-.
- **Partido anterior**: «✈ No fue al último partido · de viaje». Sale de la última convocatoria
  mandada con fecha anterior a hoy. Una convocatoria sin nadie dentro, o la de hoy mismo, no
  sirven de referencia: es mejor no decir nada que decir que no fue quien no tenía partido.
- **Motivo nuevo «de viaje»** (`conv.viaje`, símbolo ✈), junto a decisión técnica, lesión y
  sanción. En fútbol base es el motivo más corriente de todos y hasta ahora había que meterlo en
  «decisión técnica», que es justo lo contrario de lo que pasa.
- **Dónde se guarda el motivo**: columna `descartes` (texto JSON `{ recJugador: motivo }`) en la
  tabla `convocatorias`, solo en Supabase — migración `20261116120000_convocatoria_descartes.sql`,
  ya aplicada. La escribe `?res=convocatoria-enviada`, que es lo que ya se llamaba al mandar la
  convocatoria por WhatsApp: no hay un paso nuevo que recordar. El servidor solo acepta los
  cuatro motivos conocidos y claves que sean recs de verdad.
- **Permisos**: `?res=convocatorias&team=` **deja de ser legible para familia y jugador**. Antes
  pasaba el filtro -su equipo es su equipo- y ahora llevaría además el motivo por el que se quedó
  fuera cada compañero, que es información del cuerpo técnico. Su hijo sigue viendo su propio sí
  o no por `?res=hijo`, sin la lista ni los motivos de nadie.
- **`src/convocatoria.js`** (nuevo): `diasConListaReciente`, `faltasEnDias` y
  `ultimaConvocatoria`, más `MOTIVOS_DESCARTE`. Fuera de App.jsx porque las reglas no son obvias
  y así se prueban sin montar la app.
- En la demo, los jugadores no tienen ficha en la nube: dentro de una convocatoria se identifican
  por `demo-<id>` (ver `claveConvocatoria`), y hay una convocatoria de ejemplo del sábado pasado
  con tres que se quedaron fuera por motivos distintos.
- Pruebas: **`pruebas/pruebas29.mjs`** (24, sin servidor ni navegador), +1 en pruebas18 (el motivo
  llega a la columna y se filtra lo inventado) y +2 en pruebas15 (una familia no lee las
  convocatorias; el cuerpo técnico sí). Total 572 ✓ / 679 ✓.

## Mi ficha: próximo partido, convocatoria, asistencias de gol y a qué entrenos faltó (v2.97.0)
- Lo que faltaba de lo que pidió Edu el 8 nov. Todo en Mi ficha, que ven igual Jugador y Familia.
- **Próximo partido**, lo primero de la página: el día en grande, la hora, contra quién, el campo
  y un distintivo de **convocado / no convocado**. Si el día es hoy o mañana se dice así
  («¡Hoy juegas!») y la fecha pasa debajo.
- La convocatoria **no hacía falta inventarla**: el cuerpo técnico ya la guarda al mandarla por
  WhatsApp (`?res=convocatoria-enviada` escribe fecha, hora, rival, lugar y la lista de recs en
  la tabla Convocatorias). `?res=hijo` lee la primera con fecha >= hoy y devuelve solo
  `{ fecha, hora, rival, lugar, convocado }`: **su** sí o su no, nunca quién más está convocado
  ni por qué se queda fuera un compañero -los motivos de descarte son del cuerpo técnico y
  siguen sin salir del móvil del entrenador-.
- Si la lista todavía no está hecha, la tarjeta se rellena con el partido del calendario y pone
  «Lista sin salir»: saber que el sábado se juega a las 11:30 ya vale.
- **Asistencias de gol**: estaban en el acta desde siempre -se preguntan al marcar- pero no se le
  contaban a nadie. Ahora el acta guarda además `asistDorsal` y `?res=hijo` las cuenta por
  dorsal, con respaldo por nombre para las actas anteriores a este cambio. Cuarta casilla en
  «Sus partidos» (Titular · Minutos · Goles · Asist.) y `◎n` en la línea de cada partido.
- **A qué entrenos faltó**: `?res=hijo` devuelve `asistDias`, los últimos 40 días con lista y
  SOLO su casilla de cada uno. Bajo el porcentaje salen los días que no fue, con el motivo
  (Estudios, Enfermedad, Lesión, Sin explicación) y en su color. Si no faltó a ninguno, se dice.
- **Helper**: `diasHastaISO(iso)` a nivel de módulo (0 = hoy, 1 = mañana), y `diasProx` de Inicio
  pasa a usarlo en vez de repetir la cuenta.
- Pruebas: `pruebas/pruebas15.mjs` sube a 23 (+14: las asistencias por dorsal y por nombre, la
  convocatoria que viene y no la de ayer, que no se cuela quién más está convocado, el día a día
  de la asistencia y que no se cuela el de un compañero). Total 546 ✓ / 652 ✓.
- Cuidado al tocar esto: `ASIST_DIAS_DEMO` y `PROXIMA_DEMO` son FUNCIONES, no constantes, porque
  `hoyISO` y `sumarDiasISO` se declaran más abajo en App.jsx; como constantes reventarían al
  cargar el módulo (lo que caza pruebas27).

## El jugador ve su sitio en cada balón parado, en 2D y en 3D (v2.96.0)
- Segundo paso de lo que pidió Edu el 8 nov: que cada jugador abra su ficha y vea qué tiene que
  hacer en cada acción a balón parado. El primero fue la v2.95.0 (las seis situaciones).
- **Dónde**: tarjeta nueva «Balón parado · tu sitio» en Mi ficha, entre la alineación y la
  disciplina. La ven Jugador y Familia: `renderMihijo` es la misma pantalla para los dos.
- **Qué enseña**: las mismas dos filas de botones que el entrenador (lado y jugada), las
  colocaciones guardadas de esa situación, el campo con su ficha marcada y, en una frase, dónde
  le toca ponerse: «Tú vas al segundo palo». La frase sale de `zonaAbp(x, y)` — once zonas con
  las referencias del campo (línea de gol, área pequeña, punto de penalti, frontal, bandas) y
  traducida en los cinco idiomas (claves `abz.*`). Un punto en un dibujo no se recuerda el
  domingo; una frase sí.
- Solo se enseñan las colocaciones **guardadas**: lo que el entrenador está moviendo en su
  pantalla no ha salido de su móvil, y enseñar un borrador sería peor que no enseñar nada.
- **Permisos**: no hizo falta tocar el servidor. `?res=abp-corners` es un GET y `puedeEquipo`
  ya lo deja pasar para una cuenta de familia o jugador, porque `sesion.equipo` es su equipo.
- **3D** (`AbpVista3D`): reutiliza `montarPizarra3D` (Three.js), que se descarga solo al pulsar
  el botón 3D, así que la ficha del jugador no carga medio megabyte mientras no lo pida. Dos
  encuadres nuevos en `pizarra3d.js`, `abpFondo` y `abpBanda`: los cinco que había encuadran el
  campo entero y un córner salía diminuto.
- **Del tablero 2D al campo 3D** (`abpATablero`): el tablero de ABP NO está a escala -se estira
  a lo ancho para poder coger las fichas con el dedo-, así que al pasar al 3D hay que deshacer
  el estirón. A lo largo, del 7,6% al 51,2% van los 16,5 m del área EXACTOS (el punto de penalti
  cae en los 11 m y el área pequeña en los 5,5), y lo que queda por debajo se reparte hasta el
  medio campo. La portería de la jugada va siempre a la derecha.
- El balón se pinta donde lo dice el reglamento: el punto de penalti o el banderín del córner.
  En una falta lo decide dónde se pitó, que no se guarda en ninguna parte, así que no se pinta.
- **Refactor**: toda la lógica de ABP sale de `src/App.jsx` a **`src/abp.js`** (tablas, claves,
  `abpPorDefecto`, `abpConSlots`, `zonaAbp`, el paso al 3D). La usan las dos pantallas y, sobre
  todo, se puede probar sin montar la app. El dibujo del campo se queda en App.jsx como
  componente `CampoAbp`, que ahora comparten entrenador y jugador.
- **Arreglado**: el efecto que carga el ABP dependía solo de `session.team.rec`, y el equipo de
  la demo no tiene `rec`: al entrar en la demo no se volvía a disparar y la pantalla del jugador
  salía vacía. Ahora depende también de `session.email`, y en la demo cada situación trae una
  colocación de ejemplo.
- Pruebas: **`pruebas/pruebas28.mjs`** (59 comprobaciones, sin servidor ni navegador). Entre
  ellas, la regla del dedo: en un móvil de 390px ninguna pareja de fichas de ninguna colocación
  de salida queda a menos de 44px. Total 532 ✓ / 638 ✓.
- Comprobado en el navegador: las seis situaciones en Jugador y en Familia a 360/390/412px sin
  que nada se salga de ancho, el 3D montando el estadio con WebGL y sin errores de consola.
- **Pendiente de lo que pidió Edu**: si está convocado o no para el próximo partido, la hora y
  el rival, las asistencias de gol y el detalle de a qué entrenos ha faltado. La convocatoria
  hoy vive solo en el móvil del entrenador (`localStorage cb_calldraft_*`): para que el jugador
  sepa si está convocado hay que subirla a la nube como un documento de equipo, igual que el ABP
  o la alineación —y sin los motivos de descarte, que son del cuerpo técnico—.

## ABP: faltas y penaltis, no solo córners (v2.95.0)
- Pedido por Edu (8 nov 2026) como primer paso de la vista del jugador: que cada jugador vea
  "qué tiene que hacer" en cada acción a balón parado. Antes de eso hay que poder prepararlas,
  y solo existía el córner.
- **Seis situaciones**: córner, falta y penalti, cada una a favor y en contra. En la app son dos
  filas de botones -arriba el lado (el once / a favor / en contra), debajo la jugada-. Una sola
  fila de siete no cabe en un móvil de 360px, y desplazándola de lado no se ven las opciones que
  no están elegidas. La jugada se mantiene al cambiar de lado: lo normal es preparar el córner a
  favor y pasar al córner en contra.
- **Claves de almacenamiento**: `ataque`, `defensa` (el córner, se llaman así desde la primera
  versión y no se tocan para no perder lo guardado), `faltaAtaque`, `faltaDefensa`,
  `penaltiAtaque`, `penaltiDefensa`. Lista única en `CLAVES_ABP` (`src/App.jsx`), y la misma lista
  repetida en `netlify/functions/airtable.mts` para validar.
- **Servidor**: sigue siendo `?res=abp-corners` -el nombre nació con el córner y lo usan las
  versiones ya instaladas en los móviles-. La validación acepta ahora cualquiera de las seis
  claves, máximo 5 colocaciones de cada, rechaza claves desconocidas y sigue exigiendo el córner,
  para que una app antigua (que solo manda `ataque` y `defensa`) siga guardando.
- **Colocaciones por defecto**: cuatro tablas nuevas (`FALTA_ATAQUE`, `FALTA_DEFENSA`,
  `PENALTI_ATAQUE`, `PENALTI_DEFENSA`) junto a las dos del córner, en `TABLAS_ABP`. El orden de
  cada tabla importa: las coordenadas se reparten entre los puestos del sistema tal y como están
  dibujados (portero, defensas, medios, delanteros), así que el que saca la falta cae en un medio
  y los remates a los palos en los delanteros.
- Medido en un móvil de 390px: ninguna pareja de fichas a menos de 46px (el diámetro de una
  ficha), que es lo que hace falta para poder cogerla con el dedo. En la fila del borde del área
  las fichas van en zigzag: a la misma altura caben, pero el cartel con el nombre es más ancho que
  la ficha y los nombres se montaban unos encima de otros.
- **Arreglado de paso**: desde v2.93.3 se veía escrito en la pantalla de Alineación, encima del
  campo, el comentario del código que explica el `touch-pan-y` -se escribió sin las llaves, así que
  para JSX no era un comentario sino texto-.
- Pruebas: `pruebas/pruebas13.mjs` (+6: las seis se guardan y vuelven, añadir una falta no toca el
  córner, más de 5 en un penalti no cuela, una situación inventada tampoco, y una app antigua que
  solo manda el córner sigue guardando). Total 473 ✓ / 579 ✓.
- **Pendiente** (lo que pidió Edu y aún no está): la vista del jugador -ver SU colocación en cada
  situación, en 2D y en 3D, con su ficha resaltada-, minutos jugados, próximo partido con hora y
  rival, si está convocado, y goles/asistencias/asistencia a entrenamientos.

## Apuntar el resultado desde Inicio, el día del partido (v2.94.0 · v2.94.1)
- Edu: "añade aquí una opción para poner el resultado del partido el día del partido", sobre la
  tarjeta de próximo partido de Inicio. No todos los partidos se llevan con el cronómetro: hasta
  ahora, para dejar el resultado había que ir al calendario, buscar la jornada y abrir el
  formulario del partido.
- Se guarda **donde ya lo guardaba el calendario**: los campos `hg`/`ag` del propio partido. No
  hay dato nuevo ni tabla nueva, y `golesDelCruce()` ya los lee antes que el acta, así que Liga,
  la clasificación y Estadísticas lo recogen solos. `guardarResultado(f, hg, ag)` (junto a
  `guardarFixture`) actualiza `fixtures` y sube ese partido con `airEdit("partidos", …)`.
- Sale **solo el día del partido** (`diasProx === 0`) y solo a quien puede tocar el calendario
  (`can("editCal")`). Dos casillas en el orden del acta —local a la izquierda— con el nombre de
  cada equipo al lado: es la única forma de no equivocarse de lado cuando se juega fuera. Si ya
  hay resultado, la cabecera lo enseña y el botón pasa a «Cambiar resultado». Vacío ≠ 0-0: el
  botón no se activa hasta que hay algo escrito en las dos.
- **Una vez puesto, manda la vista grande** (v2.94.1): dejar las dos casillas ahí parecía que
  seguía pendiente de rellenar. Ahora sale una línea por equipo -el nuestro en negrita- con el
  gol a 30 px, coloreado según se ganara, empatara o perdiera, el chip G/E/P en la cabecera y un
  botón «Cambiar resultado» que devuelve las casillas ya rellenas (con Cancelar). Una línea por
  equipo y no "3–1" porque así no hay que acordarse de si jugábamos en casa.
- Probado en el navegador (demo, con `can` sin `esDemo` por una marca PRUEBA-TEMPORAL, luego
  revertida): botón apagado al principio, se enciende al escribir, guarda y confirma, y en Liga
  la fila del partido pasa a "J7 · sáb 7 nov · A.D. VILLA ROSA 3 · Chamartín 1 · Hoy · P" —con
  la P de perdido, así que también entra en la clasificación. Después: las casillas desaparecen,
  los goles salen a 30 px con el nuestro en rojo, «Cambiar resultado» las devuelve con el 3 y el
  1 dentro, corregir vuelve a la vista grande y Cancelar la deja como estaba. En la demo no sale
  nada de esto, porque ahí no se puede editar.

## Alineación: el dedo no desplazaba, y actualizar más a lo bruto (v2.93.3)
- Edu: "en alineación se hace difícil desplazar". El contenedor del campo llevaba `touch-none`,
  que apaga el desplazamiento táctil en TODA su superficie, y en un móvil el campo es casi la
  pantalla entera: solo se podía desplazar agarrando las franjas de alrededor.
- Arreglado sin perder el arrastre: el campo pasa a **`touch-pan-y`** y el `touch-none` se mueve
  a **cada ficha**, y solo si `can("editLineup")`. Un `touch-action` de un hijo manda sobre el
  del padre, así que el dedo sobre el césped desplaza la página y sobre una ficha la arrastra.
- Comprobado con gestos táctiles de verdad (CDP `Input.dispatchTouchEvent`, no el ratón, que no
  pasa por `touch-action`): césped → la página se desplaza (763→950) y las fichas no se mueven;
  ficha → la ficha se mueve y la página se queda quieta. En la demo las fichas no llevan
  `touch-none` porque ahí no se puede editar, así que para probarlo hay que quitar `esDemo` de
  `can` con una marca PRUEBA-TEMPORAL y volver a ponerlo.
- Edu avisó de que el aviso de versión nueva seguía saliendo: sus capturas eran de antes de que
  se desplegara el arreglo, pero por si acaso **«Actualizar» ya no hace `reload()`**, que en un
  WebView puede volver a servir lo que ya tenía. Navega a la misma dirección con un `?cb=<hora>`
  que no se puede sacar de ninguna caché, y el parámetro se quita de la barra nada más cargar.

## La alineación se iba de lado en el móvil (v2.93.2)
- Edu mandó una captura: la pantalla arrastrada hacia un lado, el contenido cortado por la
  izquierda y una franja blanca ocupando un cuarto de la derecha. En la demo no se reproducía.
- Lo dispara **el nombre de su canción**: «Wiz Khalifa - Black And Yellow [G-Mix] ft. Snoop Dogg,
  Juicy J & T-Pain.mp3». Medido en el navegador con esa canción sembrada: a 390 px de ventana,
  `scrollWidth` daba **505** — la página entera 115 px más ancha que la pantalla.
- Causa: un hijo de un contenedor flex no encoge por debajo de su contenido salvo que lleve
  `min-w-0` (su `min-width` vale `auto`). La columna de botones de la alineación medía 472 px
  dentro de un padre de 324, y por eso el `truncate` del nombre no hacía nada: no tenía contra
  qué recortar. Arreglado con `min-w-0` en esa columna (`flex flex-col items-stretch`) y en la
  raíz del selector de música. Ahora el nombre se recorta con puntos suspensivos y la página
  vuelve a medir justo lo que la pantalla.
- Es la **tercera vez** que muerde lo mismo (antes: el título de las tarjetas, ver `Card`). Por
  eso queda `herramientas/medir-ancho.cjs`: recorre 6 pestañas a 360, 390 y 412 px con un nombre
  de canción largo sembrado y dice qué elemento se sale. 18 combinaciones, todas limpias.
  No entra en `npm test` porque necesita navegador y el servidor de vista previa.

## El aviso de versión nueva no se podía quitar (v2.93.1)
- Edu mandó una captura: la franja «Hay una versión nueva de CoachBase · ACTUALIZAR» ocupando dos
  líneas enteras arriba del móvil. Comprobado en el navegador que NO es un falso positivo (con la
  misma versión no sale): el aviso era correcto —el WebView de Median mantiene la página viva
  días y yo había desplegado— pero estaba mal hecho.
- Tres fallos, los tres míos (v2.90.3): **no se podía apartar** (el único botón era Actualizar);
  **volvía en cada despliegue**, y aquí se despliega varias veces al día; y si la recarga no traía
  el JS nuevo, la franja se quedaba **para siempre y sin salida**.
- Arreglado:
  - Se guarda QUÉ versión se ha visto (`versionNueva`, el src del bundle) en vez de un sí/no, y
    un ✕ «Ahora no» la aparta anotándola en `localStorage.cb_version_oculta`. No vuelve por esa
    versión; por la siguiente sí.
  - `actualizarVersion()`: antes de recargar borra TODAS las cachés y da de baja el service
    worker (main.jsx lo vuelve a registrar al cargar). Recargar a secas no bastaba: el SW seguía
    sirviendo el JS guardado y en un WebView eso dura días. Si algo de eso falla, recarga igual.
  - Franja de una línea: de ~115 px a **38 px** medidos, texto más corto («Hay una versión
    nueva») y truncado si no cabe.
- Probado en el navegador: sale con versión nueva; el ✕ la quita y no vuelve con la misma pero sí
  con una posterior; y con una marca metida a mano en la caché `cb-shell-v4` se comprueba que
  Actualizar la tira de verdad antes de recargar.

## Reseñas de Google Play dentro de la app (v2.93.0)
- **Arquitectura detectada (importante):** la app de Android NO está en este repositorio. Es un
  **Median.co** (`co.median.android.coachbaseai`) que carga la web de Netlify **en remoto** en un
  WebView; no hay `build.gradle`, ni `AndroidManifest.xml`, ni `gradlew`, ni keystore en ningún
  sitio, y el AAB lo compila Median desde su panel. Por eso aquí NO se puede escribir la clase
  Kotlin `ReviewBridge` con `addJavascriptInterface`, ni subir el `versionCode`, ni correr
  `./gradlew bundleRelease`: no existe el proyecto. versionCode/versionName/targetSdk viven en el
  panel de Median y en Play Console.
- Camino elegido con Edu: el **plugin oficial «App Review» de Median**, que envuelve la API de
  reseñas in-app de Google. Se activa en el panel de Median y desde la web se llama con
  `median.appreview.prompt({...})`. Estado en Play (5 nov 2026): **solo pruebas internas**.
- **`src/resena.js`** — un único sitio, con los umbrales como constantes exportadas arriba:
  `ROLES_RESENA = ["director","entrenador","segundo","delegado"]` (familias fuera: no eligen la
  app, se la pone el club; jugador fuera por menor; Master y cuenta de club fuera),
  `DIAS_PRIMER_USO = 7`, `ACCIONES_MINIMAS = 3`, `DIAS_ENTRE_PETICIONES = 90`.
  `pedirResena(motivo, sesion, ahora)` apunta la acción y, solo si se cumple TODO, llama al
  puente. Devuelve el motivo de la decisión ("pedida", "sin-puente", "demo", "rol", "pocos-dias",
  "pocas-acciones", "reciente"), que es lo que miran las pruebas. Nunca lanza: lo llama código
  que acaba de guardar algo. Prefiere el puente de Median y acepta `window.AndroidReview` por si
  algún día se empaqueta a mano.
- Estado por cuenta en `localStorage`, clave `cb_review_<userId>` (`{ desde, acciones, pedida,
  ultimoMotivo }`), todo entre try/catch. La fecha de petición se escribe **antes** de abrir el
  diálogo: Google no dice si lo ha enseñado y el cupo se gasta igual.
- **Los 7 días cuentan desde la primera acción positiva**, no desde el registro: ese dato no
  existía y así no hay nada que migrar. Se peca de tarde, que es el lado bueno.
- Dónde se llama (localizado y confirmado en `src/App.jsx`), siempre justo DESPUÉS de que la
  acción salga bien, nunca al abrir la app ni en mitad de la pizarra o del cronómetro:
  - **Partido**: botón de cerrar el acta en Modo partido (`pedirResena("partido", session)` tras
    `guardarEnHistorico()` + `setActaGuardada(true)`).
  - **Convocatoria**: `marcarConvocatoriaEnviada()`, después de su guardia (no cuenta en la demo
    ni sin partido real). Cubre los tres sitios desde los que se manda.
  - **Entrenamiento**: `guardarPlantilla()` y `publicarSesion()`, ambos solo con `out.ok`. Una
    propuesta del segundo entrenador NO cuenta: todavía no hay sesión guardada.
- PROHIBIDO un botón «Valóranos» con esta API: Google limita cuántas veces aparece el diálogo y
  el botón parecería roto. Si se quiere botón, que abra la ficha de Play.
- Pruebas: `pruebas/pruebas26.mjs` (27 ✓) con window y localStorage fingidos — sin puente no
  llama, Master/demo/familia/jugador/club no llaman, 2 acciones no, la 3ª sí, no repite antes de
  90 días, cada cuenta su contador, dato corrupto y almacenamiento bloqueado no tumban nada.
  `pruebas/pruebas27.mjs` (8 ✓) monta el bundle ya construido en **jsdom 24** (de la 25 en
  adelante cambia la API): React pinta, sale la pantalla de acceso y no queda ningún error de
  arranque, que es justo lo que `vite build` no detecta. Se salta sola si no hay `dist/`.

## Ver la app como quien no paga (v2.92.0 · v2.92.1)
- Edu: "pon a edubermejo92 sin ser PRO" —para poder probar el muro de pago y el checkout de
  Stripe con una cuenta de verdad—. Dos pegas: su cuenta es PRO por el club (Chamartín Vergara
  lo tiene regalado por código, `esClubChamartinVergara` dentro de `isPro`) Y porque **las 11
  cuentas de la base tienen `prueba_hasta` = 2099-12-31**, así que hoy no hay nadie "no PRO" en
  toda la app. Quitárselo de verdad exigía tocar código igualmente.
- Elegido con él, frente a quitarle el PRO a la cuenta en permanente (perdería vídeos y Modo
  partido en su día a día con el Infantil B) o a quitar el PRO regalado del club (afectaría a
  Fidel, Manuel y el director): un **interruptor** en Mi cuenta, "Ver la app como gratis".
- `verGratis` en App.jsx: localStorage `cb_ver_gratis:<email>`, por dispositivo y por cuenta.
  Mientras está puesto, `isPro` y `pagaDeVerdad` son false, `trialDaysLeft` es 0 (si no, saltaban
  los avisos de "te quedan N días") y `lim` pasa a `LIMITS.free`. No toca la base ni a nadie más.
- Franja ámbar arriba mientras está encendido, con botón para quitarlo: sin eso es cuestión de
  tiempo que alguien lo deje puesto y crea que la app se ha roto.
- **Solo para las cuentas de `PRUEBAN_SIN_PRO`** (Edu, v2.92.1): es una herramienta para probar
  el cobro, no una opción que deba ver el cuerpo técnico de un club. Se compara contra
  `session.userId` —el id de la ficha de Usuarios— y NO contra el correo, porque el repositorio
  es público y ahí no se deja una dirección personal escrita. `sesionConYo` ya traía `userId`; se
  añadió también al entrar, para que esté sin esperar al refresco de `?res=yo`. Si una cuenta
  deja de estar en la lista, lo que tenga guardado en el móvil deja de surtir efecto.
- Ojo al probarlo en la demo: su objeto de sesión lleva `userId: 1` más abajo del todo y pisa
  cualquier id que se ponga antes. Para una prueba, añadir el `1` a `PRUEBAN_SIN_PRO` y quitarlo.
- Probado en el navegador (demo, entrenador principal): 0 candados ★ en el menú antes, 8 después;
  la cabecera pasa a "VERSIÓN BÁSICA" + "IR A PREMIUM"; Premium ofrece pagar; se apaga desde la
  franja y vuelve todo; aguanta la recarga; sin errores de JS.

## El webhook de Stripe fallaba: eventos de OTRA app y claves de ejemplo (v2.91.1)
- Stripe avisó por correo (5 nov): 35 entregas fallidas al webhook de CoachBase desde el 2 nov
  21:10:35 UTC, y amenaza con apagar el endpoint el 11 nov. En los registros de Netlify las 35
  peticiones **sí llegaban** y la función contestaba **400** = "firma no válida".
- Dos causas, independientes:
  1. **La cuenta de Stripe (EBLDigital) es compartida.** El 2 nov a las 11:59 se creó el webhook
     de TestudoTracker (`we_1UXJu2…`), y ese mismo día a las 21:10 alguien se suscribió a
     TestudoTracker Premium. En Stripe un endpoint recibe TODOS los eventos de la cuenta —no se
     pueden filtrar por app—, así que los `customer.subscription.*` de las tortugas llegaban al
     endpoint de CoachBase (`we_1TxbaJ…`), que tiene los mismos 4 tipos de evento activados.
  2. **Las claves de Stripe en Netlify siguen siendo el texto de ejemplo** de las instrucciones
     de la cabecera de stripe.mts: `STRIPE_WEBHOOK_SECRET` y `STRIPE_SECRET_KEY` valen
     `<tu_…>` en todos los contextos (producción incluida), puestos el 28/07/2026 y nunca
     sustituidos. Por eso la firma no cuadraba nunca. Consecuencia mayor: **el cobro de
     CoachBase no ha funcionado nunca**; en toda la cuenta live hay 1 sola suscripción y es de
     TestudoTracker, así que no se ha perdido ningún pago.
- Arreglado en el código (lo segundo lo tiene que poner Edu en Netlify):
  - `esNuestro()` + `ignorado()`: lo que no es de CoachBase se contesta con **200** y sin gastar
    ni una llamada a Stripe o Airtable. Se mira `metadata.app` y, si el evento no la lleva (una
    suscripción creada a mano en el panel), el price_id contra PLANES. Sin esto, en cuanto la
    firma funcionara, un cliente de TestudoTracker se habría guardado como PRO de CoachBase.
  - El checkout marca también la **sesión** con `metadata[app]`, no solo la suscripción: así
    `checkout.session.completed` se reconoce sin preguntarle el precio a Stripe.
  - `firmaValida()`: Stripe manda uno o **varios** `v1=` (mientras se rota el secreto van el
    viejo y el nuevo) y el header se leía con `Object.fromEntries`, que se queda con el último
    —una firma buena en primera posición se rechazaba—. Ahora se prueban todas. Y la `t` de la
    firma, que viajaba sin mirarse, se comprueba contra una ventana de 15 min: sin eso una
    petición válida capturada se podía repetir para siempre.
  - Si `STRIPE_WEBHOOK_SECRET` no empieza por `whsec_`, el registro lo dice con todas las
    letras en vez de un 400 mudo.
- `pruebas/pruebas25.mjs` (17 ✓, el primer test de stripe.mts): construye la función con esbuild
  y sustituye `fetch` para afirmar que un evento de TestudoTracker sale con 200 y **cero**
  llamadas, que uno de CoachBase sí se guarda, y los casos de firma (otro secreto, dos `v1` con
  la buena primero, `v0` de acompañante, firma vieja, secreto de ejemplo).
- **Secreto del webhook, resuelto (5 nov, 22:10)**: el signing secret de un endpoint solo lo
  enseña Stripe al CREARLO (`GET /v1/webhook_endpoints/{id}` no lo devuelve), así que se creó uno
  nuevo por API —`we_1UYYr0HuBVT1cFkvhtIXPhC6`, misma URL y mismos 4 eventos—, su secreto se
  guardó en `STRIPE_WEBHOOK_SECRET` de Netlify (contextos dev/branch-deploy/deploy-preview/
  production; `dev-server` se queda con el texto viejo, no lo admite la API) y el antiguo
  `we_1TxbaJ…` se dejó **desactivado** (no hay operación de borrado en el MCP de Stripe). Con eso
  los reintentos y el aviso del 11 nov se acaban.
- **Sigue pendiente de Edu**: `STRIPE_SECRET_KEY`. Stripe NO tiene API para crear ni leer una
  clave secreta —solo el panel—, así que hay que copiarla a mano en Netlify. Sin ella el webhook
  acepta y descarta bien lo de otras apps, pero una compra de CoachBase daría 500 (el handler
  llama a `customers/…` y a `line_items`), y el checkout tampoco se puede crear.

## Guía de la app para los nuevos (v2.91.0)
- Edu: "Crea un tutorial para los nuevos donde indiques funcionalidades y primeros pasos como
  añadir jugadores, dar accesos a familias, todo de la app y que puedan verlo después en
  cualquier momento".
- Textos en `src/guia.js` (ES y EN; fr/de/pt usan el inglés): `pasos` por grupo (staff,
  direccion, familia, jugador; `soloSi` = permiso de `can`), `secciones` (cada apartado con su
  `tab` para «Abrir» y para enseñar solo los del menú de ese rol; `cuenta: true` abre Mi cuenta),
  `faq` (`para: "staff" | "familia"`). Los nombres de botones son los de la app tal cual: si se
  cambia uno, cambiarlo también ahí. `pruebas/pruebas24.mjs` comprueba que ES y EN tienen lo
  mismo y que cada `tab` existe.
- Ventana `src/Guia.jsx` (React.lazy: 7,6 kB + 34 kB de textos, solo al abrirla): pestañas
  Primeros pasos (con progreso) · Funciones · Preguntas (familias: sin Funciones), buscador sin
  tildes en las tres a la vez, Esc cierra. Pinta con funciones, no componentes internos.
- Dónde se abre: «📘 Guía» al final del menú ⋯ del móvil y del lateral del ordenador; botón
  «Guía de la app» en Mi cuenta; enlace al final de la página de la familia/jugador; tarjeta
  «Primeros pasos» arriba en Inicio (equipo y club): progreso, el siguiente paso (abre la guía en
  él), «Ver la guía» y «Ocultar» (localStorage `cb_guia_oculta:<email>`). Desaparece sola cuando
  está todo lo comprobable.
- Se marcan solos (`hechosGuia` en App.jsx): plantilla (hay jugadores), fotos (alguno con
  foto), calendario (algún partido que no sea aviso PT), staff (más de un usuario), once (7+ en
  la alineación), avisos (`notisOk`), instalar (display-mode standalone); club: categorías
  (usuarios > 1), escudo; «dar acceso a las familias» no se comprueba.
- Grupo: familia/jugador por rol; dirección = cuenta del club o director/master sin rol de
  entrenador (mismo criterio que el texto de avisos de Mi cuenta); el resto, cuerpo técnico.

## El vídeo del once seguía en WebM en el móvil de Edu (v2.90.3)
- Edu (30/10, minutos después de publicar la v2.90.2) mandó el vídeo del once: WebM de
  MediaRecorder (VP9+Opus, 540x676, sin duración). O el móvil seguía con la versión anterior
  abierta, o algún codificador falló y se cayó en silencio a MediaRecorder. No se sabe cuál.
- `videoMp4.js` ya no se fía de `isConfigSupported`: prueba de verdad cada codificador antes de
  empezar. Vídeo: H.264 al tamaño justo → H.264 a múltiplos de 16 (redimensionado en un lienzo
  aparte) → H.264 por software → VP9 dentro del MP4 (Chrome lo trae siempre). Cada uno se prueba
  con un fotograma (sin error, saca algo, trae la cabecera avcC / el colorSpace del VP9). Con
  `lienzo` en `configMp4` la prueba se hace ahí y quien llama sabe antes de empezar si tiene que
  ir por MediaRecorder. Audio: se codifica entero con AAC (48k/44,1k) y si falla, no trae
  cabecera o sale mudo (se decodifica el tramo central con AudioDecoder y se compara con el pico
  de la música), Opus. Tiempos máximos en los flush (algún codificador se cuelga).
- Último recurso (MediaRecorder): MP4 con Opus antes que WebM (`video/mp4;codecs=avc1,opus`,
  Chrome 126+), nunca MP4 con AAC (salió mudo en Android). La pizarra 2D también.
- Probado (Chromium de pruebas, sin H.264 ni AAC, sin el gancho `__cbMp4Codecs`): once en MP4
  VP9+Opus con música (-17,7 dB de media); un navegador que "admite" H.264 y AAC pero fallan →
  los prueba todos y sale VP9+Opus en MP4; un audio mudo → se detecta y sale el MP4 de
  MediaRecorder. 2D y 3D en MP4.
- Registro: cada vídeo dispara `cb:video` (ruta, codificadores, intentos fallidos) y la app lo
  manda a `res=diag-video`, que solo hace `console.log("[diag-video]", …)` en la función (id de
  cuenta, versión, navegador; sin datos personales). Se lee en los logs de Netlify.
- Versión nueva: la app instalada se queda abierta días. Al volver a ella y cada 10 min pide
  `/?cb-version=…` (el service worker no lo cachea, `cb-shell-v4`) y si el JS del índice es
  otro, franja arriba «Hay una versión nueva de CoachBase · Actualizar» (recarga a mano, no sola).

## Vídeos en MP4 de verdad (v2.90.2)
- Edu: "El formato de archivo de los vídeos con música no es compatible". Desde la v2.83.2 los
  vídeos con música salían en WebM (VP9+Opus) para que sonara la música en Android; WebM no lo
  aceptan WhatsApp, Instagram, el iPhone ni muchas galerías.
- `src/videoMp4.js` (+ dependencia `mp4-muxer@5.2.2`): WebCodecs. Cada fotograma del lienzo pasa
  por el VideoEncoder H.264 del móvil (perfil baseline→main→high, nivel según tamaño) a 30 fps con
  la hora real; la música se mezcla aparte con OfflineAudioContext (`musica.renderizar()` en
  videoMarca.js, misma entrada/salida que antes) y pasa por AudioEncoder AAC (si no hay AAC, Opus
  dentro del MP4). mp4-muxer `fastStart: "in-memory"` → MP4 normal (ftyp, moov, mdat), no el
  fragmentado de MediaRecorder. Lados impares: se recorta un píxel (visibleRect).
- Lo usan: vídeo del once y vídeo de cada jugador (`grabarLienzo`, si `configMp4` da null →
  MediaRecorder como antes), los vídeos del 3D (`grabarVideo` en Pizarra3D) y el de la pizarra 2D
  (`startRecording`, con un recorder de mentira para pararlo igual).
- El Chromium de pruebas no tiene H.264 ni AAC: se probó el mismo camino con
  `window.__cbMp4Codecs = { video: "vp09.00.10.08", audio: "opus" }` y ffprobe: once 33,4 s con
  vídeo y audio cuadrados, música con entrada y salida; 3D y 2D en MP4 con moov al principio.
  Sin WebCodecs sigue saliendo el WebM de antes.

## Avisos: comprobación y aviso de prueba (v2.90.1)
- Edu: "Comprueba que funcionan los avisos" (captura de Mi cuenta con «Avisos activados").
- Estado real en producción (28/10): claves VAPID en Vault ✓; avisos-reloj ~1440 pasadas/día y
  avisos-reglas ~288/día ✓; 7 avisos enviados con éxito (resumen de partes al club, 12-27 oct, a
  DANI BERMEJO, director). Solo hay 2 suscripciones en toda la app, las dos de DANI BERMEJO; el
  cuerpo técnico del Infantil B (FIDEL entrenador, EDUARDO y MANUEL segundos) no tiene ninguna,
  así que convocatoria/partido/material no le llegan a nadie hasta que activen los avisos en sus
  móviles con su cuenta. El director no recibe los de categoría (por diseño, STAFF en avisos.mts).
- Nuevo: `res=push-prueba` → `programarPrueba()` (avisos.mts) mete en push_programados un aviso
  `cb-prueba` a 30 s para ESE móvil (solo si la suscripción es suya; uno pendiente por móvil) y
  sale por avisos-reloj, como los de verdad: se puede cerrar la app y ver que llega.
  enviarProgramados: url "/?tab=partido" solo para `cb-reloj`. Pruebas en pruebas18 (+4).
- Mi cuenta → Avisos: «✓ Este móvil está apuntado en el servidor» cuando `pushEstado === "ok"`
  (antes el botón solo reflejaba el permiso del navegador), botón «📨 Enviar aviso de prueba» y
  texto según el rol (`p.notiHintClub` para club/director sin rol de cuerpo técnico).

## Jugadas 3D de ejemplo y vídeo de un toque (v2.90.0)
- Edu: "Crea varias jugadas predeterminadas 3D que luego se puedan editar, porque ahora es difícil
  crear una jugada 3D o 2D y que se guarde en vídeo".
- `src/jugadasModelo.js`: 9 jugadas (pared y tiro, desdoble, salida desde el portero, centro al
  segundo palo, tercer hombre, contraataque 3x2, cambio de orientación, balón a la espalda, córner
  al primer palo). Formato del creador (fichas `l9`/`r4` + `balon`, `balonEn`, acciones), atacando
  a la derecha; nombre/descripción en 5 idiomas, categoría y `vista` de cámara (detrás de la
  portería que se ataca; la salida, detrás de la nuestra). pruebas23.mjs (47) las monta todas.
- Pizarra3D: `base` ahora es estado (antes, las fichas de la pizarra sin más). «📚 Jugadas de
  ejemplo» en el panel de crear (abierto de entrada si no hay jugadores), en Jugadas →
  «📚 Jugadas 3D de ejemplo» (`ver3D = "modelos"`) y en el aviso de pizarra vacía del modo ver.
  Al elegir una: fichas, pasos, nombre, cámara y se reproduce sola (`arrancar`). Se edita como
  cualquier otra; al guardar va con `nueva: true` → jugada nueva (no pisa la abierta).
- 2D: `pasosDeJugada()` (jugada3d.js) saca los pasos de la pizarra de una jugada 3D; se ponen al
  guardarla y al abrir una jugada con `jugada3d`. «⏺ Vídeo» de la pizarra con ≥2 pasos graba una
  sola pasada y se descarga solo al acabar (`recRef.unaVuelta`, `pasoRef`); el archivo lleva el
  nombre de la jugada. Probado: mp4 del 3D y webm del 2D se descargan sin tocar nada más.

## Accesos rápidos legibles en el ordenador (v2.89.1)
- Edu: "Los accesos rápidos no se leen bien en escritorio". En el ordenador la tarjeta de Inicio
  va en la columna estrecha (230-360 px) y seguía con tres botones por fila (60-100 px cada uno):
  "ASISTENCI-A", "MATERIA-L". Ahora: `lg:grid-cols-1` con icono al lado; tablet, tres por fila;
  móvil, dos por fila con el icono encima (al lado, "Estadísticas" no cabía en 158 px). Medido sin
  cortes de 390 a 1920 px.

## Invitar al club a quien ya tiene cuenta · menú · sin cargas (v2.89.0)
- Edu: "Quiero poder añadir desde club a un entrenador registrado aparte (Yen en el Chamartín)".
  Yen Fabricio Mesa se registró solo (plan Gratis) en el "club" «Mi equipo» con un «Alevín A»
  vacío; createUser contestaba `exists` ("Ese correo ya tiene ficha") y no había salida.
- Invitación con aceptación, no traspaso directo (si no, cualquier club se llevaría la cuenta
  de otro con saber su correo). `usuarios.invitacion_club` (JSON, fldInvitaClubQ9, migración
  20261027120000, aplicada en producción): { club, equipo, rol, rolesExtra, por, fecha }.
  - `invitarAlClub` (club/director/master; rol entrenador/segundo/delegado; categoría del club;
    plazas): no_existe · ya_en_club · no_invitable (familia/club/director) · otro_club (su club
    tiene cuenta Club o director activos) · limite_alcanzado. Devuelve `rec`.
  - `responderInvitacionClub {aceptar}`: aceptar = club, equipo (o el primero del club), rol,
    roles extra, plan Oficial y se borra la invitación; su equipo anterior no se toca.
  - `anularInvitacionClub {usuarioRec}`: solo el club que invitó.
  - login y `res=yo` devuelven `user.invitacion` (nombres, sin ids); GET usuarios por club
    devuelve `invitados` (solo a quien dirige el club; el correo, no el nombre).
- App: en Usuarios, si el alta dice `exists` y quien da de alta dirige el club, sale «Invitar al
  club» con el mismo rol y categoría; lista «Invitaciones pendientes» con «Anular». Quien está
  invitado ve arriba (cualquier pestaña) «{club} te invita a unirte» con Aceptar/Rechazar; al
  aceptar se pide `yo`, se guarda la sesión (`sesionConYo`, también la usa el refresco al
  arrancar) y se recarga. Pruebas: pruebas22.mjs (29).
- Menú lateral de ordenador: el atajo de WhatsApp de Convocatoria va en una línea propia debajo
  (`atajoWaConvocatoria(alPulsar, enLinea)`); al lado dejaba 131 px y con la fuente de respaldo
  de Windows "Convocatoria" salía cortada. En el móvil sigue al lado.
- Cargas físicas fuera de Lesiones (Edu): se quitaron renderCargas/renderHistorico/
  renderMolestias, el semáforo de la ficha, la columna de la plantilla, los puntos de la
  alineación y la línea de la lista PRO. Se mantienen `cargas`/`setCargas` y su sincronización:
  la pretemporada guarda ahí `_sesion` (qué sesión del plan toca). Los datos viejos siguen en
  `equipos.cargas_fisicas` por si se quieren recuperar.

## Asistencia solo en días de entreno o partido (v2.88.0)
- Edu: "Solo se pasa lista días de entrenamiento y partidos, el resto de días no aparece claro".
- `queHayElDia(fecha)` (App.jsx, junto a renderAsistencia): partidos del día sin los avisos PT,
  y entreno si el día está en `trainDays`, hay sesión publicada con esa fecha o el borrador de
  Entrenamiento es de ese día. OJO: `sesionDelDia` ya existe (pretemporada), no reutilizar el
  nombre. `diaConSesion(desde, ±1)` busca hasta 62 días el anterior/siguiente con sesión o con
  lista ya pasada; `etiquetasSesion(fecha)` da las chapas (Partido · J6 · rival · hora /
  Entrenamiento · hora / Sesión extra).
- Asistencia: chapas bajo la fecha; las flechas saltan entre días con sesión (la fecha sigue
  abriendo cualquier día). Día sin sesión y sin lista: tarjeta «Sin entreno ni partido» con los
  días fijos, botones Anterior/Siguiente y «Hubo sesión extra: pasar lista igualmente» (solo
  editSquad; `asistExtra` = esa fecha). Sin resumen del día en esos días. Día futuro con sesión:
  aviso «aún no ha llegado» en vez de «no se pasó lista». Historial con las chapas por día.
- Inicio («Asistencia de hoy»): día sin sesión → «Hoy no hay entreno ni partido» + próximo; día
  con sesión → «Hoy: Entrenamiento · 18:30» encima de «Pasar lista».
- Disciplina → Pasar lista: al cambiar la fecha elige solo Partido/Entrenamiento si el día solo
  tiene uno, y avisa si ese día no hay nada en el calendario.

## Jugadas 3D animadas (v2.87.0)
- `jugador3D` (src/pizarra3d.js) es ahora un muñeco articulado: cadera → muslos → rodillas
  (gemelo con el color de la camiseta y bota), torso → hombros → codos, cabeza con pelo.
  Geometrías compartidas; el estado va en `obj.userData.anim`. Sigue con aro, rótulo y
  cilindro de toque, y a escala EXAGERA.
- `tickCuerpos` (cada fotograma) saca la velocidad del desplazamiento de la ficha (un salto
  de >4 m en un fotograma es recolocar, no correr) y mezcla carrera procedimental (zancada,
  brazos a la contra, inclinación, bote) con reposo (respira y mira al balón). Encima van
  gestos con duración (`DUR_GESTO`): chut, control, celebra y estirada del portero.
- Sincronía en `tickPaso`: los `vuelo` llevan `de`/`para` (src/jugada3d.js). El chut arranca
  ARMADO (0,26 s) antes de que salga el balón; si el pase sale nada más empezar el paso, el
  reloj se adelanta (`adelanto`) para que se vea armar la pierna. Quien recibe controla al
  llegar; tras un tiro, el tirador celebra y el contrario más cercano a donde va (≤14 m) se
  estira ~0,35 s antes de que llegue. El balón rueda (`tickBalon`, gira sobre el eje
  perpendicular a su marcha) y en conducción va a toques al ritmo de la zancada.
- Vale para «Reproducir», la animación de pasos y el vídeo (todo pasa por el mismo bucle).
  En el Chromium sin GPU del entorno de pruebas va a 5–9 fps; en un móvil va a lo normal.

## Cambios con marca y animación (v2.86.0)
- Modo partido (hacerCambio → `cambioAnim` ~4 s): en el campo pequeño el que sale (ficha
  fantasma roja) se va hacia la banda y después el que entra llega a su puesto (cb-entra +
  onda verde); aviso arriba «⇄ Cambio min · ↑ entra · ↓ sale» (portal a body). Todo el
  partido: flecha ↑ en la ficha de quien entró y chips «↑ min′» / «↓ min′» en la plantilla
  (`marcasDeCambios()` a partir de los eventos). Keyframes en src/index.css; con «reducir
  movimiento» no hay animación ni fantasma. Los cambios antes del saque (cambiarTitular) no
  se animan: no son cambios del acta.
- Directo: datosVivo manda `cambios` (min, entra, sale con el formato de nombre elegido),
  limpiarDatos los admite (máx. 30) y NO generan push. /vivo los lista («Cambios» con ▲/▼) y
  saca un rótulo abajo, tipo tele, al llegar uno nuevo. Demo de /vivo: cambio a los 20 s.

## Retransmisión: familias con cuenta y botón visible (v2.85.0)
- La familia y el jugador ven el directo en su página (DirectoEquipo, arriba del todo) sin el
  enlace: marcador, minuto que corre, último gol y «Ver el directo». Se pregunta una vez a
  `GET res=retransmision&team` (puedeEquipo; vivo.mts activaDeEquipo) y luego se sigue por
  `res=vivo&c=` (cacheado en la CDN). Cada 8 s en juego, cada minuto si no. Solo se enseña
  en juego, en el descanso, el día del partido antes de empezar y 6 h tras el final.
  Componente propio para que el segundero no repinte toda la app.
- En Modo partido el botón ya no es una píldora en la esquina: barra ancha arriba
  («📡 Retransmitir a las familias»; en directo, verde «En directo para las familias»).

## Liga y alineación por partido (v2.84.0)
- Pestaña «Liga» (`tab` "liga", en «Día de partido"): todos los partidos del calendario
  (filtro Liga = jornada numérica / Todos) con resultado, G-E-P, resumen de la temporada
  (jugados, G/E/P, GF/GC, puntos) y, al tocar uno, su acta del Modo partido (cronología,
  jugadores con titular/minutos/goles/tarjetas, árbitro) y su alineación guardada.
- Enlace acta↔partido: las actas nuevas guardan `partido` (rec o id del partido; lo pone
  matchInfo.partido al venir del calendario); las viejas se reconocen por jornada + rival o
  fecha. Las que no casan con ningún partido salen en «Otros partidos con acta». El acta
  ahora guarda también la asistencia de cada gol (`asist`).
- Alineación por partido: `equipos.alineaciones_partidos` (JSON, solo Supabase,
  fldAlinPartidosQ8), recurso `res=alineaciones-partidos` (hasta 80 partidos, 300 KB, en la
  cola sin conexión). En Alineación, fila «Por partido» (selector con ✓, Cargar / Guardar
  la actual / ✕); también desde el detalle del partido en Liga.
- El menú por rol guardado por el Master en `config` no tenía «liga»: se añadió a mano en
  Supabase (director, entrenador, segundo, delegado) tras publicar. Una pestaña nueva NO
  aparece sola si hay menú personalizado guardado: hay que añadirla ahí también.
- Seguridad (arreglado aquí): los documentos por equipo (cargas, asistencia, pase-lista,
  plan, jugadas, pretemporada, alineacion, favoritas, abp-corners) dejaban leer y escribir a
  cualquier director/club de CUALQUIER club. Ahora todos usan `puedeEquipo(team)`.
- Demo: J1–J4 de liga jugadas con acta (LIGA_DEMO) y J5 con resultado sin acta.

## Vídeos con logo y música (v2.83.0)
- El vídeo del once y el de cada jugador llevan el logo «CoachBase AI by EBLDigital»
  (`public/marca/coachbase-ebl.png`, sobre tarjeta blanca): en el del once, en la portada,
  como marca de agua arriba a la derecha y en grande al cierre; en el individual, pequeño
  abajo y 1 s final en grande (el vídeo pasa de 5 a 6 s).
- Música: por defecto la pista propia `public/musica/coachbase-intro.mp3` (38,7 s, en bucle,
  compuesta con `herramientas/componer-musica.py`, sin derechos de terceros). El entrenador
  puede elegir «Mi canción» del móvil: se guarda solo en su dispositivo (IndexedDB) y nunca
  se sube. Edu pasó «Dakota» de Stereophonics: NO se metió en el repo (es público y la web
  la repartiría a todos los clubes); puede elegirla él como canción propia.
- `src/videoMarca.js`: logo, música (Web Audio → MediaStreamDestination, el AudioContext se
  crea dentro del clic por Safari) y `grabarLienzo`. Lienzo de 540×676: alto PAR, H.264 no
  admite medidas impares.
- Formato (v2.83.2): WebM VP9/VP8 + Opus primero. Con MP4, Chrome en Android usa el AAC del
  teléfono y el vídeo de Edu (Android, Chrome, «Mi canción» = Dakota) salió MUDO en la
  galería. El MP4 queda para Safari, que no graba WebM. Un medidor (AnalyserNode) comprueba
  que la música suena al grabar; si no, avisa (`vm.silent`) en vez de entregar un vídeo mudo.
  De un MP3 largo solo se descomprime el principio (2,5 MB tras la etiqueta ID3).
- Arreglado de paso: el vídeo individual pintaba nombre/club en gris oscuro y el dorsal en el
  acento tal cual, ilegibles sobre el fondo oscuro con un club de color oscuro; y la foto se
  cargaba sin crossOrigin (lienzo "manchado" con fotos de Supabase).

## Netlify (lecciones)
- El conector MCP de Netlify (manage-env-vars) dice "upserted" pero NO guarda nada si se le pasan
  scopes parciales (p. ej. ["functions","runtime"]) o is_secret=true con scopes "all". Solo funciona
  con scopes ["all"], y nunca marca la variable como secreta: eso hay que hacerlo desde el panel.
  Comprobar siempre con getAllEnvVars después.
- Las variables solo llegan a las funciones tras un deploy nuevo (push a la rama de producción
  `claude/coachbase-chamartín-documento-hy5fa3`).

## Pruebas
- `npm test` = `pruebas/todas.mjs`: todas las pruebas en modo Airtable (fakeair) y en modo Supabase
  (PGlite = Postgres real + `pruebas/fakesupabase.mjs`). 2026-12-06: 767 ✓ / 906 ✓, 0 fallos.
- Desde la sesión de Claude NO hay red hacia airtable.com ni supabase.co (proxy 403): la prueba
  real contra Supabase la hace la propia app en Netlify.

## Otras apps / cuentas
- **PadelPulse Live**: Supabase `fdlcdzlvvxqhzougcjwd` (ya estaba en Supabase; no se tocó).
- **Cat Health Tracker**: movido a la cuenta **edubon007** → proyecto `drlqsrqgvdurrvllyvim`
  (org `olljrvfudamfvdhfjtyr`; edubermejo92 es Developer ahí, no cuenta para el límite Free).
  Esquema, Vault (VAPID + cron_secret), Edge Function `send-reminder-pushes`, usuario (mismo id y
  contraseña), datos y suscripción push copiados. App (repo Edubermejo92/Cat-Health-Tracker-Repo)
  apuntando al nuevo proyecto (commit 4c0dfe3 en main). Proyecto viejo `vwdnipvfjqeeezuhjstk` borrado.
- Bases Airtable de EBLDigital (no son de este repo): CRM Chatbot `appHdsn9XmJrbnCem`,
  Social Images Relay `appGthxV35Lb9qih6`, WhatsApp `appreBtChstRh79je`.
- Límite Supabase Free: 2 proyectos activos por usuario (sumando orgs donde es Owner/Admin).

## Decisiones
- 2026-10-12: migrar solo CoachBase AI; auth propia se mantiene; app solo con datos de prueba.
- 2026-10-12: CoachBase va al proyecto `vjsowjjdeufpeiwmtnmr`; Cat Health se va a edubon007.
- 2026-10-12: adaptador en vez de reescritura; tablas tipadas (no JSON genérico); adjuntos privados
  con enlaces firmados de 7 días.
