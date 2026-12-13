# Asistente IA (chat PRO con Claude Haiku 5.5)

Rama: `claude/chat-ia` (sale de producción v3.20.0). **Unida a producción el 13 dic 2026 (v3.21.1)**,
con `ANTHROPIC_API_KEY` puesta por Edu en Netlify.

## Qué es

Un botón flotante (abajo a la derecha, en toda la app salvo Modo partido) abre un chat en el que
el cuerpo técnico pregunta por **su** equipo en lenguaje normal: quién juega más o menos, rachas,
goleadores, alineación para el próximo partido, qué sistema encaja, y entrenamientos (de la
biblioteca de CoachBase o creados a medida por categoría, objetivo y número de jugadores).

- **Quién lo ve**: cuerpo técnico y dirección (entrenador, segundo, delegado, director, cuenta de
  club, Master). **Nunca** familia ni jugador.
- **Quién puede preguntar**: quien es PRO con el mismo criterio que la app (`isPro`): suscripción de
  Stripe activa o en prueba, «Prueba hasta» vigente, club C.D. Chamartín Vergara o Master. El resto ve
  el botón con la etiqueta PRO y, al tocarlo, una explicación con «Ver PRO» (en el iPhone, «No
  incluido en tu plan», sin enlace de compra, por la regla 3.1.1 de Apple).
- **Panel**: equipo activo, estado (Activo / Te quedan pocas / Sin consultas / No disponible / En
  pausa), contador «12 de 100 consultas este mes · te quedan 88» con barra, historial de sus
  consultas, «Nueva conversación», «Borrar historial», copiar respuesta y sugerencias.
- **Límites**: 100 consultas al mes por persona (mes natural, hora de Madrid, se renueva el día 1);
  aviso a partir del 80 %; corte al llegar. Además: máximo 5 preguntas por minuto y 1000 caracteres
  por pregunta. Si la IA falla, rechaza la pregunta o la clave no vale, **la consulta no cuenta**.

## Cómo encaja con lo que ya había

| Pieza | Dónde |
|---|---|
| Función del servidor | `netlify/functions/chat-ia.mts` (`?action=estado`, `historial`, `preguntar`, `borrar`) |
| Contexto, seudónimos e instrucciones (puro, probado) | `netlify/lib/chat-ia.mts` |
| Sesión firmada (`x-cb-token`) | `netlify/lib/sesion.mts` (mismo token y secreto que el login) |
| Tablas nuevas (aplicadas en Supabase) | `supabase/migrations/20261212120000_chat_ia.sql`: `chat_ia_uso`, `chat_ia_mensajes` y las funciones `chat_ia_reservar` / `chat_ia_cerrar` |
| Panel | `src/ChatIA.jsx` (carga aparte, textos en 5 idiomas), montado en `App.jsx` |
| Pruebas | `pruebas/pruebas42.mjs` (67 comprobaciones) |

- **Premium** se decide en el servidor en cada consulta, no se fía de la app: lee `usuarios`
  (estado, «Prueba hasta», club), `suscripciones` (por el correo **de la sesión**) y `clubes`.
- **El equipo** tiene que ser el de su sesión; la dirección y la cuenta de club alcanzan a las
  categorías de su club (igual que `puedeEquipo` en `airtable.mts`).
- **El cupo** se reserva de forma atómica en Postgres (`chat_ia_reservar`): dos peticiones a la vez
  no pueden pasarse del tope.
- **Datos usados** (Supabase): ficha deportiva de `jugadores`, `actas` (minutos, goles, asistencias,
  tarjetas), `partidos` (calendario y resultados), `convocatorias`, `equipos` (categoría, formato,
  sistema, asistencia a entrenar, alineaciones guardadas, planificación), `entrenamientos` del equipo
  y plantillas del club, y la biblioteca de ejercicios de CoachBase (va en el código). Los minutos
  se calculan con `src/estadisticas.js`, igual que en la pantalla de Estadísticas (≈ = estimado).

## Privacidad (los jugadores son menores)

- A Anthropic **no** llega ningún nombre: cada jugador va como `JG01`, `JG02`… y el servidor vuelve a
  poner el nombre en la respuesta. Si el entrenador escribe un nombre en la pregunta («¿y Santiago
  Bo?»), se cambia por su código antes de enviarla (nombre completo, nombre + apellido aunque esté
  abreviado, nombre de pila o apellido si son únicos; sin distinguir tildes). Un apodo que no esté en
  la ficha no se reconoce.
- **Nunca** se envía: salud (lesiones, molestias, avisos médicos, motivo de una falta: un lesionado
  va como «no disponible»), fotos, fechas de nacimiento, familias, correos, pagos ni disciplina. La
  consulta a Supabase pide solo las columnas deportivas.
- El historial se guarda en Supabase con los nombres (no sale de ahí), lo puede borrar cada uno, se
  borra solo al año y desaparece al eliminar la cuenta (borrado en cascada).
- Política de privacidad y página de eliminar cuenta actualizadas (Anthropic como encargado).
  **Conviene que lo revise quien lleve la privacidad de EBLDigital** antes de abrirlo a clubes.

## Coste

Haiku 5.5: 0,10 $ / millón de tokens de entrada y 0,50 $ / millón de salida (prompts ≤ 100.000
tokens; aquí son unos 5.000–9.000). Las instrucciones y la biblioteca son iguales para todos y van
en caché; los datos del equipo, en caché durante la conversación.

| | Por consulta | 100 consultas (tope del mes) |
|---|---|---|
| Normal (≈6.000 entrada, 500 salida) | ≈0,0009 $ | ≈0,09 $ |
| Larga (sesión completa, 9.000 / 2.000) | ≈0,002 $ | ≈0,20 $ |

Con 100 entrenadores PRO al tope: unos 10–20 $ al mes. Cada consulta deja en el registro de Netlify
sus tokens y su coste aproximado, y `chat_ia_uso` guarda los tokens del mes por persona.

## Lo que tienes que hacer tú (Edu)

1. **Clave de Anthropic**: en https://platform.claude.com crea una clave para CoachBase y pon un
   **límite de gasto mensual** (p. ej. 20 $) con aviso por correo. La clave no se pasa por ningún
   chat ni va al repositorio.
2. **Netlify → Environment variables**:
   - `ANTHROPIC_API_KEY` = la clave, **marcada como secreta**, ámbito Functions. Para probar, solo
     en «Deploy previews» / «Branch deploys»; para producción, también en «Production».
   - Opcionales: `CHAT_IA_LIMITE` (por defecto 100) y `CHAT_IA_ACTIVO=no` para apagarlo sin desplegar.
   - **Nunca** con prefijo `VITE_`: Vite la metería en la web pública.
3. ~~Supabase~~: migración `20261212120000_chat_ia.sql` **aplicada** el 12 dic 2026 (tablas con
   RLS y sin políticas; las funciones solo las puede ejecutar el servidor).
4. **Probar** en el deploy preview de la rama con una cuenta PRO, y revisar unas cuantas respuestas.
5. **Fusionar** la rama a producción cuando te convenza.

## Correcciones tras la prueba real (13 dic 2026, v3.21.1)

| Problema en la prueba | Causa | Arreglo |
|---|---|---|
| «Menos minutos» no coincidía con «Menor participación» de Estadísticas (salía Oliver, faltaban Martín y Matteo) | El chat quitaba a los no disponibles del ranking (Estadísticas no) y no veía las convocatorias guardadas solo en el móvil | La app manda al servidor los minutos tal cual los calcula Estadísticas y el ranking usa su mismo criterio: toda la plantilla, de menos a más y, a igualdad, por dorsal. Los no disponibles y los de apoyo salen marcados |
| «21 disponibles» y luego 24 jugadores en la alineación | El modelo contaba de cabeza | La disponibilidad usa el criterio de la app (lesionado o sancionado = no disponible, duda aparte) y el mismo número que «Disponibles» en Inicio. La alineación se pide como datos: el servidor quita a los no disponibles (y a los no convocados si hay convocatoria), repetidos y códigos inventados, deja exactamente 11 (o 7) titulares y escribe los recuentos él mismo |
| Entrenamiento de 75′ con bloques que sumaban 71 | El modelo sumaba de cabeza | El entrenamiento se pide como datos y el servidor ajusta los bloques para que sumen exactamente la duración pedida (el ajuste va a la parte principal más larga; ningún bloque baja de 3′). La respuesta termina con «Total: 12 + 22 + … = 75′» |
| Asteriscos a la vista | El visor solo entendía `**negrita**`; el modelo usaba `*cursiva*` | El visor pinta negrita, cursiva y negrita+cursiva, convierte las tablas en líneas y quita cualquier asterisco suelto. Arregla también las respuestas antiguas del historial |
| Goleadores | Bien: sin goles por jugador lo dijo | Se mantiene y se refuerza: si un dato no existe, lo dice y recomienda cómo registrarlo |

Las preguntas libres siguen igual (esfuerzo bajo). Alineación y entrenamiento usan respuesta con
esquema JSON y esfuerzo medio (algo más de coste, ~0,002–0,004 $). Si la API rechazara el esquema, se
repite la pregunta en texto normal.

## Crear y enviar sesiones desde el chat (v3.21.2, rama `claude/chat-crear-entreno`, 13 dic 2026)

Antes el asistente escribía la sesión pero no la creaba. Ahora, debajo de cada sesión (también las
del historial) salen dos botones:
- **Crear en Entrenamiento**: la monta en Modo entrenamiento (fecha, hora, objetivo, bloques y
  duración) para revisarla; luego «Guardar sesión completa» la comparte, como siempre.
- **Enviar al equipo**: además la publica para ese día (la ve el cuerpo técnico en Entrenamiento y en
  Inicio). Un segundo entrenador que no puede publicar la manda como propuesta, igual que en la app.

La fecha sale de la pregunta: «hoy», «mañana», «pasado mañana»; si no dice nada, el próximo día de
entreno del calendario. Los ejercicios de la biblioteca entran con su pizarra y su ficha; los
inventados, con su organización, reglas, material y variantes. El panel lee la sesión de la propia
respuesta (el servidor siempre la escribe con el mismo formato), así que no hace falta guardar nada
nuevo en Supabase. Solo aparece para quien puede editar o proponer entrenamientos.

## El asistente como agente: lo cambia él mismo (v3.21.4, misma rama)

Sustituye a los botones de la v3.21.2–3.21.3 (y quita los enlaces de WhatsApp del chat: WhatsApp se
sigue enviando desde cada pantalla, como siempre). Ahora el entrenador le habla y el asistente
**hace el cambio en la app** con herramientas (tool use de la API), sin pasos intermedios:

| Pides | Lo que hace |
|---|---|
| «Pon el once para el sábado», «pon a Jugador 12 por Jugador 2», «cambia a 4-4-2» | Alineación: once completo, un cambio o el sistema (los jugadores se recolocan) |
| «Haz la convocatoria», «añade a X», «quita a Y» | Convocatoria: reemplaza, añade o quita; si no hay partido puesto, usa el próximo del calendario |
| «Crea el entrenamiento de hoy de 75′» | Entrenamiento: lo monta en Modo entrenamiento (fecha, objetivo, bloques con su pizarra si son de la biblioteca) |
| «…y envíalo al equipo» | Además lo publica (o lo manda como propuesta si no puede publicar). Solo si se pide expresamente |
| «Llévame a Convocatoria» | Abre esa pantalla |

Debajo de la respuesta sale lo que ha hecho («✓ Alineación puesta», «✓ Cambio en el once: entra … por …»),
**Ver en {pantalla}** (cierra el chat y la abre) y **↩ Deshacer** (vuelve a como estaba antes de esa
respuesta).

Cómo funciona:
- El panel manda con cada pregunta el estado actual de la app (alineación y sistema, convocatoria,
  entrenamiento abierto) con los jugadores ya en código (JG01…), y qué puede tocar ese usuario.
- El servidor solo ofrece las herramientas permitidas (editar o proponer alineación / entrenamiento,
  editar convocatoria) y las valida: nunca mete en el once ni convoca a un jugador no disponible
  (lo dice en la respuesta), cuadra los minutos de la sesión y comprueba que el sistema existe.
- Si la API rechazara las herramientas, repite la pregunta sin ellas (respuesta solo de texto).
- Los cambios se aplican en el dispositivo como si los hiciera el entrenador a mano, así que se
  guardan y sincronizan igual que siempre. No hay tablas nuevas en Supabase.

## Pendiente / siguientes pasos

- Respuesta en streaming (ahora llega entera en 2–6 s).
- Los planes de club (Club S/M/L) hoy solo amplían plazas: el cuerpo técnico de un club que paga
  **no** es PRO en la app (ni, por tanto, en el asistente) si no paga cada uno. Es una decisión de
  negocio pendiente, anterior a este chat.
- Las sesiones de entrenamiento que solo están en el móvil no llegan al asistente (salvo la que
  está abierta en Entrenamiento al preguntar): en la nube no hay ninguna todavía.
