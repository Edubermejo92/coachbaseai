# Acciones futuras

## Asistente IA (chat PRO con Claude Haiku 5.5) — EN PRODUCCIÓN desde el 13 dic 2026 (v3.21.1)
Ver `CHAT_IA.md`.
1. [x] **Edu — Anthropic**: crear la clave de API para CoachBase en platform.claude.com y poner límite
       de gasto mensual (p. ej. 20 $) con aviso.
2. [x] Netlify: `ANTHROPIC_API_KEY` (secreta, ámbito Functions; primero solo previews). Opcionales:
       `CHAT_IA_LIMITE`, `CHAT_IA_ACTIVO=no`. Nunca con prefijo `VITE_`.
3. [x] Supabase: migración `20261212120000_chat_ia.sql` aplicada el 12 dic 2026.
4. [x] Probar en el deploy preview con una cuenta PRO; revisar respuestas reales.
5. [x] Fusionado con el OK de Edu (13 dic). [ ] Revisión de privacidad (encargado Anthropic) antes de ofrecerlo a otros clubes.
6. [x] Planes de club → PRO para todo su cuerpo técnico: hecho en la rama `claude/club-pro` (v3.22.0), pendiente de probar y fusionar.
7. [ ] Fase 2: «Guardar como entrenamiento», «Aplicar alineación», streaming.

## Publicidad con AdMob en la app de iPhone (v3.20.0, 9 dic 2026) — PREPARADA, APAGADA
Ver MEMORIA_PROYECTO.md («Publicidad»). La verían el entrenador con plan gratis y las familias.
1. [ ] **Edu — AdMob**: crear la app iOS «CoachBase AI» y un bloque de anuncios Banner en admob.google.com
       (cuenta edubermejo92, la que ya tiene AdMob).
2. [ ] Cambiar en `ios/App/App/Info.plist` el `GADApplicationIdentifier` de PRUEBA de Google por el ID real de la app.
3. [ ] Netlify: `VITE_ADMOB_IOS_BANNER_ID` = ID del bloque (no secreto). Para probar, `VITE_ADMOB_PRUEBAS=1`.
4. [ ] En el Mac: `npm install` y `npm run ios` (Node 24), probar en iPhone que el banner no tapa la barra inferior.
5. [ ] App Store Connect → Privacidad: añadir «Datos de uso / Identificadores — Publicidad de terceros» (no rastreo).
       Rellenar `app-ads.txt` en ebldigital.com.es y ponerlo como web del desarrollador.
6. [ ] Android (Median, co.median.android.coachbaseai): AdMob no está hecho; iría por el plugin de AdMob de Median.
7. [ ] Web: el banner de AdSense ya sigue la misma regla, pero sigue apagado (IDs XXXX) hasta que AdSense apruebe la cuenta.

## Acceso con Google (9 dic 2026)
1. [x] Proyecto de Google Cloud `coachbase-ai`, pantalla de consentimiento **en producción**.
2. [x] Netlify: `VITE_GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_ID` = cliente web 186140461041-q1clo69qs1r6nob2qgk1qt4b34hcqcdi;
       `GOOGLE_IOS_CLIENT_ID` = 186140461041-3k0rur32ovg9sdoiflk1jennvmg6797v (esquema com.googleusercontent.apps.186140461041-3k0rur32ovg9sdoiflk1jennvmg6797v).
3. [x] Quitado el recuadro blanco del botón de Google en la pantalla oscura (commit 4d34b66).
4. [ ] Sign in with Apple y App Store: en pausa hasta tener cuenta del Apple Developer Program.

## App de iPhone en la App Store (v3.19.0, 8 dic 2026)
Todo el detalle en `IOS_APP_STORE.md`. Rama `claude/app-ios`, ya en producción.
1. [ ] **Edu — Apple Developer** (99 €/año; mejor como organización EBLDigital con D-U-N-S).
2. [ ] **Edu — App ID** `com.ebldigital.coachbaseai` con Sign In with Apple.
3. [ ] **Edu — clave .p8** de Sign in with Apple → Netlify `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` (secreta).
4. [x] Unidas a producción `feature/oauth-google-apple` y `claude/app-ios` (8 dic 2026, v3.19.0).
5. [ ] **Edu — Mac**: Xcode, Node 24, `npm install`, `npm run ios`, equipo de firma; probar en iPhone (§3.6).
6. [ ] **Edu — App Store Connect**: app, privacidad (igual que PrivacyInfo.xcprivacy), edades,
       capturas 6,9", cuenta de prueba de revisión y notas en inglés (§3.7). Subir build y enviar.
7. [ ] Opcional: Google en el iPhone (cliente OAuth iOS, `GOOGLE_IOS_CLIENT_ID`, `.env.local`, `GOOGLE_REVERSED_CLIENT_ID`).
8. [ ] Icono 1024 definitivo hecho por diseño (el actual se ha ampliado de 512).
9. [ ] Fase 2: avisos push nativos (APNs), compras dentro de la app para el PRO individual si Apple
       lo pide (3.1.3(b)), iPad, Android con Capacitor en lugar de Median.

## Biblioteca de entrenamientos y pizarra (v3.11.0, 6 dic 2026)
Hecho en la rama `claude/biblioteca-entrenamientos` (ver MEMORIA_PROYECTO.md).
1. [x] Publicado: unida a la rama de producción el 6 dic 2026 (v3.11.0) a petición de Edu.
2. [ ] **Edu — revisar el contenido**: los 50 ejercicios los ha escrito Claude (originales). Conviene
       que un entrenador los lea por categoría y ajuste tiempos, espacios o textos a la metodología
       del club antes de anunciarlo.
3. [ ] Traducir los textos de los ejercicios (hoy solo en español; la pantalla sí está en 5 idiomas).
4. [ ] Más ejercicios por categoría (sobre todo porteros y ABP de cadete a senior) con el mismo
       formato: pruebas34 comprueba que cada uno nuevo esté completo y no repita animación.
5. [x] Vídeo de cada ejercicio desde la pizarra animada (⏺ Vídeo, MP4 con título y pasos) — v3.11.1.
6. [ ] Opcional: al editar los pasos de una copia, poder editar también la animación (hoy se cambia
       la pizarra por una jugada guardada, pero los pasos animados no se reescriben a mano).
7. [ ] Opcional: varios balones a la vez en la animación (el motor lleva uno: los ejercicios con un
       balón por jugador se animan siguiendo a uno).
9. [ ] Edu — revisar las 24 situaciones de partido (src/situaciones.js) con ojo de entrenador:
       colocaciones, alturas del bloque y textos; añadir más (balón parado, 1-4-2-3-1, fútbol 7).
8. [ ] Visual: los conos y setas de las jugadas ya guardadas se ven ahora naranjas y amarillos y el
       balón con gajos (posiciones y todo lo demás, igual). Si algún club lo prefiere gris, es
       COL_FICHA en App.jsx.
10. [x] Asistencia y pase de lista guardados por `rec` y no por puesto, con conversión automática
       de lo antiguo (v3.16.0). Queda por puesto, igual que antes: la alineación, la convocatoria
       abierta y los motivos de descarte (viven poco y se rehacen cada partido).
11. [x] Minutos estimados (35 por partido de titular) con las alineaciones guardadas (v3.17.0).
12. [ ] Edu — en la nube solo hay 3 jornadas con el once guardado (J6, J7, J9) y ninguna
       convocatoria enviada. Para que cuenten todos los convocados (v3.18.0), mandar cada
       convocatoria desde la app (queda en la nube) o guardarla en el historial; y guardar el
       once de cada jornada desde Alineación con el partido elegido.
13. [ ] Opcional: subir a la nube el historial de convocatorias del móvil (`calls`, hoy solo en
       localStorage) para que los minutos estimados salgan igual en todos los móviles.

## Reseñas de Google Play (v2.93.0, 7 nov 2026)
La parte web está hecha y desplegada; el puente nativo lo tiene que encender Edu.
1. [ ] **Edu — Median**: activar el plugin **App Review** en el panel de Median.co y reconstruir
       la app. Sin eso, `median.appreview.prompt` no existe y el helper no hace nada (que es lo
       que pasa hoy: en el navegador y en la app actual no se pide ninguna reseña).
2. [ ] **Edu — probar bien**: la API NO funciona con un APK de depuración instalado a mano. Hay
       que probarlo desde la **pista de prueba interna** o con la **compartición interna de
       apps** de Play Console, con la cuenta de Google que tenga acceso.
       Para forzar el diálogo sin esperar 7 días, borrar `cb_review_<userId>` de localStorage y
       bajar los umbrales a mano en `src/resena.js`, o usar el flujo de pruebas que documenta
       Google (FakeReviewManager no aplica aquí: el código nativo es de Median).
3. [ ] **A las 2–4 semanas**: mirar en Play Console → Calificaciones y reseñas si han entrado
       reseñas nuevas y qué nota traen. Si no entra ninguna, el problema es el cupo de Google o
       que el plugin no está activo, no los umbrales.
4. [ ] **Decidir si las familias entran en `ROLES_RESENA`**. Hoy NO están: no eligen la app, se
       la impone el club, así que su reseña dice poco de la app y mucho del club. Pero son la
       mayoría de los usuarios: si hacen falta reseñas en volumen, es la palanca. Se cambia en
       una línea de `src/resena.js`.
5. [ ] Si alguna vez se quiere un botón «Valóranos» en Mi cuenta, que abra
       `https://play.google.com/store/apps/details?id=co.median.android.coachbaseai`, NUNCA la
       API in-app: Google limita cuántas veces se enseña el diálogo y el botón parecería roto.

## Migración Airtable → Supabase (CoachBase AI)
Hecho por Claude (2026-10-12, rama `ccr-70f0cfbb-b7o161`):
- [x] Proyecto Supabase `vjsowjjdeufpeiwmtnmr` reactivado; esquema viejo apartado a `coachbase_julio`.
- [x] 16 tablas + triggers de enlaces + RLS + bucket privado `coachbase` aplicados en Supabase.
- [x] Adaptador `netlify/lib/supabase-airtable.mts` enchufado en `airtable.mts` y `stripe.mts`.
- [x] Función de migración única `netlify/functions/migrar.mts`.
- [x] Pruebas: todas en modo Airtable y en modo Supabase (Postgres real) + adaptador + migración. Verde.
- [x] Política de privacidad y README actualizados.

Pendiente (en este orden):
1. [x] Rama desplegada en producción (Netlify publica `claude/coachbase-chamartín-documento-hy5fa3`).
2. [x] Claude (con la clave que pasó Edu): en Netlify → Environment variables:
       `SUPABASE_URL` = https://vjsowjjdeufpeiwmtnmr.supabase.co
       `SUPABASE_SERVICE_ROLE_KEY` = Supabase → Project Settings → API Keys → service_role (o secret key)
       `MIGRAR_CLAVE` = una frase larga inventada. NO quitar `AIRTABLE_TOKEN`.
       Y volver a desplegar (Deploys → Trigger deploy).
3. [x] Copia hecha por Claude (2026-10-12) desde Supabase con pg_net: "Copia terminada ✓", las 16 tablas
       cuadran (105 registros), 23 archivos en el bucket, 198 enlaces sin rotos ni asimétricos.
4. [x] `MIGRAR_CLAVE` borrada de Netlify.
   [ ] Edu: entrar en la app y revisar: login, plantilla, partidos, escudos/fotos, alineación,
       guardar algo y recargar.
5. [ ] Edu: en Netlify marcar `SUPABASE_SERVICE_ROLE_KEY` como secreta (el conector no puede) y,
       mejor aún, rotarla: Supabase → Settings → API Keys → nueva secret key → pegarla en Netlify
       (marcando "Contains secret values") → redeploy → borrar la vieja en Supabase.
6. [ ] Poner `AUTH_SECRET` en Netlify algún día (si se quita AIRTABLE_TOKEN sin él, todos tienen que
       volver a entrar; con usuarios de prueba no importa).
7. [ ] Tras 2–4 semanas sin incidencias: quitar `AIRTABLE_TOKEN`, borrar la base Airtable
       (la política de privacidad dice que la copia temporal se elimina) y, si se quiere, el esquema
       `coachbase_julio` y el trigger `on_auth_user_created` de auth.users (desde el panel de Supabase).

Mejoras opcionales detectadas (no se han tocado para no cambiar el comportamiento):
- [ ] El panel Master "Uso de Airtable" contará 0 con Supabase: retirarlo o cambiarlo por consumo de Supabase.
- [ ] Subir un escudo/foto AÑADE un adjunto (como hacía Airtable) y la app muestra el primero: el
      escudo nuevo no se ve si ya había uno. Ya pasaba con Airtable. Arreglo: sustituir en vez de añadir.
- [ ] Borrar un registro no borra sus archivos del bucket (Airtable sí). Limpieza periódica.
- [ ] Plan Free de Supabase pausa el proyecto tras 1 semana sin uso: pasar a Pro antes de tener clubes reales.

## Avisos push (v2.67.0)
- [x] Hecho y probado (servidor, app, service worker, 40 comprobaciones propias). Publicado.
- [x] Datos ya en Supabase: los avisos funcionan.
- [ ] Edu: en el móvil, Mi cuenta → Avisos en este móvil → activar. Probar con un partido el finde.
- [ ] Claude: tras la primera semana, mirar en Netlify los logs de avisos-reglas / avisos-reloj.
- [ ] Opcional: textos del servidor en el idioma de cada persona (hoy en español).
- [ ] Opcional: avisos a familias (decidido de momento que no).

## Sincronización sin conexión (v2.68.0)
- [x] Cola sin conexión, icono ☁️ con estado y "Sincronizar ahora", refresco al volver a la app.
      Probado: 37 comprobaciones (pruebas19) + prueba en navegador sin red → con red.
- [ ] Edu: probarlo de verdad: modo avión, marcar asistencia o cambiar una lesión, ver el ☁️
      con el número, quitar el modo avión y comprobar en otro móvil que llega.
- [ ] Opcional: subir a la nube lo que hoy solo vive en un móvil (jugadas de pizarra, borrador
      del entreno, historial de llamadas). No se eligió esta vez.
- [ ] Opcional: partes de material con foto sin red (necesitan el rec para adjuntar la foto).
- [ ] Opcional: tiempo real (que el cambio de otro entrenador aparezca sin salir y volver).

## Cat Health → cuenta edubon007
- [x] Hecho y comprobado (ver MEMORIA_PROYECTO.md). Proyecto viejo borrado por Edu.
- [ ] Edu: en el proyecto nuevo, Auth → URL Configuration: Site URL y Redirect URLs = las de la app.

## Otros
- [ ] Decidir si las bases Airtable de EBLDigital (CRM Chatbot, Social Images, WhatsApp) también se migran
      (están fuera de este repo; probablemente las usan escenarios de Make).
