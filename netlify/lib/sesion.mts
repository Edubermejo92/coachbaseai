/* La sesión firmada de CoachBase (cabecera x-cb-token), leída fuera de
   airtable.mts. Es el mismo token y el mismo secreto que firma el login: un
   cuerpo en base64url con { id, email, rol, equipo, exp } y su HMAC-SHA256.
   (stripe.mts tiene su propia copia de esto desde antes; esta es la que usa
   el asistente IA.) */
const AUTH_SECRET = () =>
  Netlify.env.get("AUTH_SECRET") || Netlify.env.get("AIRTABLE_TOKEN") || Netlify.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const unb64u = (t: string) => {
  const p = t.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(p + "=".repeat((4 - (p.length % 4)) % 4)), (c) => c.charCodeAt(0));
};
const b64u = (b: Uint8Array) =>
  btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hmac(msg: string): Promise<string> {
  const k = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(AUTH_SECRET()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg))));
}
const iguales = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};
export type Sesion = { id: string; email: string; rol: string; equipo?: string | null; exp: number };
export async function leerSesion(req: Request): Promise<Sesion | null> {
  if (!AUTH_SECRET()) return null;
  const t = req.headers.get("x-cb-token") || "";
  const i = t.indexOf(".");
  if (i < 1) return null;
  const cuerpo = t.slice(0, i), firma = t.slice(i + 1);
  if (!iguales(await hmac(cuerpo), firma)) return null;
  try {
    const p = JSON.parse(new TextDecoder().decode(unb64u(cuerpo)));
    return p && p.id && p.exp && p.exp > Date.now() ? p : null;
  } catch { return null; }
}
