// Cada parte tiene su cronómetro. El acta y el directo usan el minuto
// acumulado, sin arrastrar el descuento de la parte anterior.
export const ET_HALF_MIN = 15;

export function inicioParte(half, halfMin) {
  return half <= 2 ? (half - 1) * halfMin : 2 * halfMin + (half - 3) * ET_HALF_MIN;
}

export function tiempoPartido(half, {halfMin, added}, secs) {
  const periodLen = half <= 2 ? halfMin : ET_HALF_MIN;
  const periodBase = inicioParte(half, halfMin);
  const elapsedMin = Math.floor(secs / 60);
  const minute = elapsedMin + periodBase;
  const overMin = Math.max(0, elapsedMin - periodLen);
  const dispAbs = overMin > 0 ? `${periodBase + periodLen}+${overMin}` : String(minute);
  const endSecs = (periodLen + (Number(added) || 0)) * 60;
  const leftSecs = Math.max(0, endSecs - secs);
  return {periodLen, periodBase, minute, overMin, dispAbs, endSecs, leftSecs};
}
