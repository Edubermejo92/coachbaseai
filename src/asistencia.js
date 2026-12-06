/* ============================================================
   Asistencia guardada por jugador, no por puesto
   ------------------------------------------------------------
   La asistencia del día y el pase de lista de Disciplina son documentos
   con la forma { día: { jugador: marca } }. Hasta la v3.15 el «jugador»
   era su `id`, que es su PUESTO en la lista de la plantilla (1, 2, 3…): si
   se borraba a alguien del medio, al volver a cargar la plantilla los de
   detrás corrían un puesto y heredaban las marcas del de al lado.

   Ahora se guarda con el `rec` del jugador (su id en la base, que no cambia
   nunca). La pantalla sigue trabajando con el `id` de cada jugador, como
   siempre; la traducción se hace solo al leer y al guardar:
   · `porId`: lo guardado → lo que usa la pantalla.
   · `paraGuardar`: lo de la pantalla → lo que se guarda, sin perder las
     marcas de jugadores que ya no están en la plantilla.

   Lo antiguo (claves numéricas) se sigue leyendo como antes, por puesto, y
   se convierte a `rec` en cuanto se guarda. Son funciones puras: se prueban
   sin navegador (pruebas/pruebas35.mjs).
   ============================================================ */

/* Una clave antigua: el puesto en la plantilla. Un `rec` nunca es solo
   cifras (en Airtable empieza por "rec"; en Supabase es el mismo texto). */
export const esPuesto = (k) => /^\d+$/.test(String(k));

/* Con qué clave se guarda a un jugador: su `rec`, o su `id` si todavía no
   lo tiene (un alta que espera en la cola sin red, o la demo). */
export const claveJugador = (p) => (p?.rec ? String(p.rec) : String(p?.id ?? ""));

/* Lo guardado → por `id` de la plantilla que hay ahora en pantalla. Las
   marcas de quien ya no está en la plantilla no se enseñan (se conservan
   al guardar, ver paraGuardar). Si un mismo jugador tiene marca por `rec`
   y por puesto el mismo día, gana la de puesto: solo la puede haber
   escrito después un móvil con la app sin actualizar. */
export const porId = (guardado, players) => {
  const lista = Array.isArray(players) ? players : [];
  const idDeRec = new Map(lista.filter((p) => p && p.rec).map((p) => [String(p.rec), String(p.id)]));
  const out = {};
  for (const [dia, marcas] of Object.entries(guardado && typeof guardado === "object" ? guardado : {})) {
    if (!marcas || typeof marcas !== "object") continue;
    const d = {};
    for (const [k, v] of Object.entries(marcas)) if (!esPuesto(k) && idDeRec.has(k) && v) d[idDeRec.get(k)] = v;
    for (const [k, v] of Object.entries(marcas)) if (esPuesto(k) && v) d[k] = v;
    out[dia] = d;
  }
  return out;
};

/* Lo de la pantalla (por `id`) → lo que se guarda (por `rec`). `antes` es
   lo que había guardado: de ahí se conservan las marcas de los jugadores
   que ya no están en la plantilla, para que darlos de baja no borre lo que
   hicieron. Un `id` sin jugador en la plantilla se deja como estaba. */
export const paraGuardar = (pantalla, antes, players) => {
  const lista = Array.isArray(players) ? players : [];
  const recDeId = new Map(lista.map((p) => [String(p.id), p.rec ? String(p.rec) : null]));
  const recsDeAhora = new Set(lista.filter((p) => p && p.rec).map((p) => String(p.rec)));
  const previo = antes && typeof antes === "object" ? antes : {};
  const out = {};
  for (const [dia, marcas] of Object.entries(pantalla && typeof pantalla === "object" ? pantalla : {})) {
    const d = {};
    for (const [k, v] of Object.entries(previo[dia] || {})) if (!esPuesto(k) && !recsDeAhora.has(k) && v) d[k] = v;
    for (const [k, v] of Object.entries(marcas && typeof marcas === "object" ? marcas : {})) {
      if (!v) continue;
      d[recDeId.get(String(k)) || String(k)] = v;
    }
    out[dia] = d;
  }
  return out;
};

/* ¿Queda algo guardado por puesto que se pueda pasar ya a `rec`? Solo si
   ese puesto tiene jugador con `rec` en la plantilla. */
export const quedanPuestos = (guardado, players) => {
  const conRec = new Set((Array.isArray(players) ? players : []).filter((p) => p && p.rec).map((p) => String(p.id)));
  return Object.values(guardado && typeof guardado === "object" ? guardado : {})
    .some((m) => m && typeof m === "object" && Object.keys(m).some((k) => esPuesto(k) && conRec.has(k)));
};

/* La marca de un jugador en un día de lo GUARDADO (para quien no tiene la
   plantilla con ids, como el servidor al responder a una familia): primero
   por `rec`, y si no, por su puesto (lo antiguo). */
export const marcaGuardada = (marcas, rec, puesto) => {
  if (!marcas || typeof marcas !== "object") return "";
  if (puesto != null && marcas[String(puesto)]) return String(marcas[String(puesto)]);
  if (rec && marcas[String(rec)]) return String(marcas[String(rec)]);
  return "";
};
