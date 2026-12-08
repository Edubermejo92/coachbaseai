/* ============================================================
   Cuentas borradas: sus sesiones dejan de valer al momento
   ------------------------------------------------------------
   La sesión es un token firmado que dura un año y el servidor no consulta
   la base en cada petición (ver leerSesion). Sin esto, quien borra su
   cuenta desde la app seguiría pudiendo leer los datos de su equipo con el
   token que tuviera guardado. Se apunta su id en una lista (Netlify Blobs)
   y cada instancia de la función la relee como mucho una vez por minuto.
   Si Blobs no está disponible (pruebas en local), vale la memoria del
   proceso.
   ============================================================ */
import { getStore } from "@netlify/blobs";

const STORE = "cuentas-borradas";
const CLAVE = "lista";
const memoria = new Set<string>();
let cache: { hasta: number; ids: Set<string> } | null = null;

const leerLista = async (): Promise<string[]> => {
  try {
    const d = await getStore(STORE).get(CLAVE, { type: "json" });
    return Array.isArray(d) ? d.map(String) : [];
  } catch { return []; }
};

export async function anotarCuentaBorrada(id: string): Promise<void> {
  if (!id) return;
  memoria.add(id);
  try {
    const lista = await leerLista();
    if (!lista.includes(id)) {
      lista.push(id);
      await getStore(STORE).setJSON(CLAVE, lista);
    }
  } catch { /* sin Blobs: queda en memoria */ }
  cache = null;
}

export async function cuentaBorrada(id: string): Promise<boolean> {
  if (!id) return false;
  if (memoria.has(id)) return true;
  if (!cache || cache.hasta < Date.now()) cache = { hasta: Date.now() + 60000, ids: new Set(await leerLista()) };
  return cache.ids.has(id);
}
