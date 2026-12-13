/* ================= PLAN DE CLUB → PRO PARA SU CUERPO TÉCNICO =================
   Los planes Club S, M y L se venden como «Todo el cuerpo técnico del club en
   PRO». Hasta la v3.22 solo ampliaban plazas: PRO lo tenía únicamente quien
   pagaba con su propio correo. Aquí se decide, sin red (pruebas/pruebas43),
   si el club de alguien tiene un plan de club vigente. Lo usan:
   · netlify/functions/stripe.mts (?action=estado), que es de donde la app
     saca si la cuenta es PRO al entrar;
   · netlify/functions/chat-ia.mts, que lo comprueba en cada consulta.
   Quién paga el plan se sabe por su correo: es una persona del club (la que
   lo contrató desde la app), y su suscripción lleva el precio del plan. */

/* Precios de Stripe de los planes de club (los mismos que PLANES en
   stripe.mts: si se crea un precio nuevo, añadirlo en los dos sitios). */
export const PRECIOS_CLUB: Record<string, string> = {
  club_s: "price_1TxtqkHuBVT1cFkv2X2R9Q69",
  club_m: "price_1TxtqsHuBVT1cFkvSnpwAwgY",
  club_l: "price_1TxtqxHuBVT1cFkvTeJDrEkK",
};
export const NOMBRE_PLAN_CLUB: Record<string, string> = { club_s: "Club S", club_m: "Club M", club_l: "Club L" };
export const nivelDePrecio = (price: unknown): string | null =>
  Object.keys(PRECIOS_CLUB).find((k) => PRECIOS_CLUB[k] === String(price || "")) || null;

/* A quién alcanza: el cuerpo técnico y la dirección. Familia y jugador ya
   tienen su parte gratis y no ocupan plaza. */
export const ROLES_PLAN_CLUB = ["entrenador", "segundo", "delegado", "director", "club"];

const norm = (v: unknown) => String(v ?? "").trim().toLowerCase();
const sinAcentos = (v: unknown) => norm(v).normalize("NFD").replace(/[̀-ͯ]/g, "");
/* «Activa» o «Periodo de prueba», y sin pasar la fecha de fin si la tiene:
   el mismo criterio que el PRO individual (CON_PRO en stripe.mts). */
export const suscripcionVigente = (estado: unknown, fin: unknown, ahora = new Date()) =>
  ["activa", "periodo de prueba"].includes(sinAcentos(estado)) && (!fin || new Date(String(fin)) > ahora);

export type SubClub = { email: string; estado: string; fin?: string | null; price: string };
/* subs: suscripciones (cualquiera); correosDelClub: los de las personas del
   club. Devuelve el plan vigente de más nivel, o null. */
export function planDelClub(subs: SubClub[], correosDelClub: string[], ahora = new Date()) {
  const del = new Set(correosDelClub.map(norm).filter(Boolean));
  const orden = ["club_l", "club_m", "club_s"];
  let mejor: { nivel: string; nombre: string; fin: string | null } | null = null;
  for (const s of subs || []) {
    const nivel = nivelDePrecio(s?.price);
    if (!nivel || !del.has(norm(s.email)) || !suscripcionVigente(s.estado, s.fin, ahora)) continue;
    if (!mejor || orden.indexOf(nivel) < orden.indexOf(mejor.nivel)) mejor = { nivel, nombre: NOMBRE_PLAN_CLUB[nivel], fin: s.fin || null };
  }
  return mejor;
}
