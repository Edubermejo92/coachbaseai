/* ============================================================
   Biblioteca de entrenamientos: piezas comunes
   ------------------------------------------------------------
   Cada ejercicio se escribe EN METROS sobre el campo de verdad (105×68,
   el centro del campo es el 0,0; la x crece hacia la portería que se ataca
   y la y hacia la banda de abajo) y aquí se traduce a la pizarra de
   1000×640 que usan la pizarra 2D, el 3D y el motor de jugadas
   (jugada3d.js). Así el espacio que dice el texto ("20 × 15 m") es el
   rectángulo que se dibuja, y las fichas se colocan a las distancias que
   se van a marcar en el campo.

   Cada PASO del texto es una fase de la animación: las acciones que van
   "a la vez" (a()) forman un solo paso. pruebas34 comprueba que cuadran.

   Todo el contenido es original, escrito para CoachBase.
   ============================================================ */

export const KX = 976 / 105, KY = 616 / 68;
/* Metros (desde el centro del campo) → pizarra. */
export const P = (x, y) => ({ x: Math.round(500 + x * KX), y: Math.round(320 + y * KY) });

export const CATEGORIAS = [
  { k: "prebenjamin", n: "Prebenjamín", edad: "6–7 años", f: "Fútbol 7" },
  { k: "benjamin", n: "Benjamín", edad: "8–9 años", f: "Fútbol 7" },
  { k: "alevin", n: "Alevín", edad: "10–11 años", f: "Fútbol 7" },
  { k: "infantil", n: "Infantil", edad: "12–13 años", f: "Fútbol 11" },
  { k: "cadete", n: "Cadete", edad: "14–15 años", f: "Fútbol 11" },
  { k: "juvenil", n: "Juvenil", edad: "16–18 años", f: "Fútbol 11" },
  { k: "senior", n: "Senior", edad: "Adultos", f: "Fútbol 11" },
];

/* Objetivo del ejercicio y en qué parte de la sesión encaja. */
export const OBJETIVOS = [
  { k: "calentamiento", n: "Calentamiento", icono: "🔥", parte: "inicio" },
  { k: "tecnica", n: "Técnica", icono: "⚽", parte: "principal" },
  { k: "tactica", n: "Táctica", icono: "🧠", parte: "principal" },
  { k: "fisico", n: "Físico integrado", icono: "⚡", parte: "principal" },
  { k: "porteros", n: "Porteros", icono: "🧤", parte: "principal" },
  { k: "abp", n: "Balón parado", icono: "🚩", parte: "principal" },
  { k: "calma", n: "Vuelta a la calma", icono: "🌙", parte: "final" },
];

/* Material: clave → cómo se nombra. El número de cada ejercicio va en su
   ficha ({ conos: 4, balones: "1 por jugador" }). */
export const MATERIAL = {
  balones: ["balón", "balones"],
  conos: ["cono", "conos"],
  setas: ["seta", "setas"],
  picas: ["pica", "picas"],
  escalera: ["escalera de coordinación", "escaleras de coordinación"],
  vallas: ["valla baja", "vallas bajas"],
  miniporterias: ["miniportería", "miniporterías"],
  porteria: ["portería reglamentaria", "porterías reglamentarias"],
  petos: ["peto", "petos"],
};
export const textoMaterial = (m = {}) => Object.entries(m).map(([k, v]) => {
  const [uno, varios] = MATERIAL[k] || [k, k];
  if (v === true) return varios;
  if (typeof v === "string") return `${varios} (${v})`;
  return `${v} ${v === 1 ? uno : varios}`;
});

/* ---------- fichas ----------
   Jugadores: L = los nuestros (blanco o el color del equipo), R = rivales o
   defensores, C = comodines, servidores y el entrenador (amarillo). El
   número es el dorsal que se ve; "p" es el portero (P) y "e" el
   entrenador (E). */
const etiqueta = (n) => (n === "p" ? "P" : n === "e" ? "E" : String(n));
export const L = (n, x, y) => ({ id: `l${n}`, type: "home", label: etiqueta(n), ...P(x, y) });
export const R = (n, x, y) => ({ id: `r${n}`, type: "away", label: etiqueta(n), ...P(x, y) });
export const C = (n, x, y) => ({ id: `c${n}`, type: "neutral", label: n === "e" ? "E" : `C${n === 1 ? "" : n}`.slice(0, 3), ...P(x, y) });
export const B = (x, y) => ({ id: "balon", type: "ball", label: "", ...P(x, y) });
export const cono = (x, y, color) => ({ type: "cone", label: "", ...P(x, y), ...(color ? { color } : {}) });
export const seta = (x, y, color) => ({ type: "disc", label: "", ...P(x, y), ...(color ? { color } : {}) });
export const pica = (x, y) => ({ type: "pica", label: "", ...P(x, y) });
/* Escalera y valla: rot 0 = a lo largo del campo; 90 = de banda a banda. */
export const escalera = (x, y, rot = 0) => ({ type: "escalera", label: "", rot, ...P(x, y) });
export const valla = (x, y, rot = 90) => ({ type: "valla", label: "", rot, ...P(x, y) });
/* Miniportería: rot 0 = la boca mira a la izquierda (se tira hacia la
   derecha); 180 = a la derecha; 90 = arriba; 270 = abajo. */
export const mini = (x, y, rot = 0) => ({ type: "goal", label: "", rot, ...P(x, y) });

/* Colores de los conos-semáforo y de los petos. */
export const ROJO = "#E53935", AMBAR = "#FFB300", VERDE = "#2E9E4F", AZUL = "#1E63D6";

/* ---------- acciones (ver jugada3d.js) ---------- */
const pts = (lista) => (lista || []).map(([x, y]) => P(x, y));
const idDe = (j) => String(j);
export const pase = (a) => ({ tipo: "pase", a: idDe(a) });
export const corre = (j, x, y, por) => ({ tipo: "desmarque", j: idDe(j), hasta: P(x, y), ...(por ? { por: pts(por) } : {}) });
export const conduce = (x, y, por) => ({ tipo: "conduccion", hasta: P(x, y), ...(por ? { por: pts(por) } : {}) });
export const tiro = (x, y) => ({ tipo: "tiro", hacia: P(x, y) });
export const presiona = (j) => ({ tipo: "presion", j: idDe(j) });
export const arrastra = (j, def, x, y) => ({ tipo: "arrastre", j: idDe(j), def: idDe(def), hasta: P(x, y) });
export const dobla = (j, comp, x, y) => ({ tipo: "doblar", j: idDe(j), comp: idDe(comp), hasta: P(x, y) });
/* "a la vez que la anterior": forma un paso con ella. */
export const a = (accion) => ({ ...accion, junto: true });

const lim = (v, a0, b0) => Math.max(a0, Math.min(b0, v));

/* Monta la ficha completa de un ejercicio a partir de lo que se escribe a
   mano. `zona` = [centro x, centro y, largo, ancho] en metros: el espacio
   de trabajo, que se dibuja y al que se acercan la pizarra y la cámara. */
export function ejercicio(def) {
  const [cx, cy, largo, ancho] = def.zona;
  const z0 = P(cx - largo / 2, cy - ancho / 2), z1 = P(cx + largo / 2, cy + ancho / 2);
  /* Encuadre 25:16 (el de la pizarra) con margen alrededor de la zona. */
  const mx = (z1.x - z0.x) * 0.14 + 30, my = (z1.y - z0.y) * 0.14 + 30;
  let w = z1.x - z0.x + mx * 2, h = z1.y - z0.y + my * 2;
  if (w / h > 1000 / 640) h = (w * 640) / 1000; else w = (h * 1000) / 640;
  w = Math.min(1000, w); h = Math.min(640, h);
  const ccx = (z0.x + z1.x) / 2, ccy = (z0.y + z1.y) / 2;
  const encuadre = {
    x: Math.round(lim(ccx - w / 2, 0, 1000 - w)), y: Math.round(lim(ccy - h / 2, 0, 640 - h)),
    w: Math.round(w), h: Math.round(h),
  };
  /* Fichas más pequeñas cuanto más pequeño es el espacio: en una zona de
     15 m las de siempre (unos 4 m de diámetro) se tapan unas a otras. */
  const escala = def.escala ?? Math.round(lim(encuadre.w / 900, 0.42, 1) * 100) / 100;
  let m = 0;
  const tokens = def.fichas.map((f) => (f.id ? f : { ...f, id: `m${++m}` }));
  return {
    ...def,
    material: def.material || {},
    tokens,
    shapes: [{ id: "zona", tool: "zone", pts: [z0, z1], color: "#FFFFFF", width: 1 }],
    encuadre,
    escala,
    espacio: `${largo} × ${ancho} m`,
  };
}
