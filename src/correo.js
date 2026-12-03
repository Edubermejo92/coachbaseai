/* Sugerencias para el correo mal escrito (acceso, registro, recuperar). */
/* Erratas de dominio frecuentes -una letra cambiada, quitada o de más-
   contra los proveedores de siempre. Solo sugiere: nunca cambia el correo
   sin que se toque la sugerencia. Ver pruebas/pruebas32. */
export const DOMINIOS_COMUNES = ["gmail.com", "hotmail.com", "hotmail.es", "outlook.com", "outlook.es", "yahoo.com", "yahoo.es", "icloud.com", "live.com", "msn.com", "telefonica.net"];
const distanciaEdicion = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
};
export function sugerirCorreo(v) {
  const s = String(v || "").trim().toLowerCase();
  const m = /^([^\s@]+)@([^\s@]+)$/.exec(s);
  if (!m) return "";
  const [, usuario, dominio] = m;
  if (DOMINIOS_COMUNES.includes(dominio)) return "";
  /* gmail.es no existe: es gmail.com */
  if (dominio === "gmail.es") return `${usuario}@gmail.com`;
  let mejor = "", dist = 3;
  for (const d of DOMINIOS_COMUNES) {
    const x = distanciaEdicion(dominio, d);
    if (x < dist) { dist = x; mejor = d; }
  }
  return mejor && dist <= 2 && dominio.length >= 5 ? `${usuario}@${mejor}` : "";
}
