/* ============================================================
   CORS para la app nativa (iPhone con Capacitor)
   ------------------------------------------------------------
   La web llama a sus funciones desde el mismo dominio y no necesita nada
   de esto. La app de iPhone, en cambio, vive en capacitor://localhost y
   llama a https://coachbase-ai.netlify.app/.netlify/functions/…: para el
   navegador de la app eso es OTRO origen, y como manda la cabecera
   x-cb-token, antes de cada llamada pregunta (OPTIONS) si se le deja.
   Solo se abre a los orígenes de las apps nativas, nunca a cualquiera: una
   web ajena no puede llamar al servidor desde el navegador de nadie.
   ============================================================ */
export const ORIGENES_APP = [
  "capacitor://localhost", /* iOS */
  "ionic://localhost",
  "https://localhost",     /* Android (Capacitor) */
  "http://localhost",
];

const cabeceras = (origen: string): Record<string, string> => ({
  "Access-Control-Allow-Origin": origen,
  "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, x-cb-token",
  "Access-Control-Max-Age": "86400",
  Vary: "Origin",
});

export const conCors = (handler: (req: Request, ctx?: any) => Promise<Response>) =>
  async (req: Request, ctx?: any): Promise<Response> => {
    const origen = req.headers.get("origin") || "";
    const permitido = ORIGENES_APP.includes(origen);
    if (req.method === "OPTIONS") {
      return new Response(null, { status: permitido ? 204 : 403, headers: permitido ? cabeceras(origen) : {} });
    }
    const res = await handler(req, ctx);
    if (!permitido) return res;
    /* Las respuestas pueden traer cabeceras inmutables: se copia. */
    const h = new Headers(res.headers);
    for (const [k, v] of Object.entries(cabeceras(origen))) h.set(k, v);
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  };
