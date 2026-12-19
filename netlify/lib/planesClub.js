/* Catalogo de planes (Stripe live, cuenta EBLDigital) */
export const PLANES = {
  mensual:   "price_1TxatlHuBVT1cFkv7MVZ5Zjv",
  temporada: "price_1TxtqeHuBVT1cFkvF1XzDMcP",
  club_s:    "price_1TxtqkHuBVT1cFkv2X2R9Q69",
  club_m:    "price_1TxtqsHuBVT1cFkvSnpwAwgY",
  club_l:    "price_1TxtqxHuBVT1cFkvTeJDrEkK",
};

// El PRO individual de un entrenador no convierte al club en cliente de pago.
export function estadoPlanClub(suscripciones) {
  let prueba = false, sinIdentificar = false;
  for (const { estado, precio } of suscripciones) {
    if (!["activa","active","periodo de prueba","trialing"].includes(estado)) continue;
    if ([PLANES.club_s,PLANES.club_m,PLANES.club_l].includes(precio)) {
      if (estado === "activa" || estado === "active") return "pro";
      prueba = true;
    } else if (![PLANES.temporada,PLANES.mensual].includes(precio)) sinIdentificar = true;
  }
  return prueba ? "prueba" : sinIdentificar ? "desconocido" : "sin";
}
