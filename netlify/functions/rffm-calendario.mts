import { rest, supabaseActivo } from "../lib/supabase-airtable.mts";
import { sincronizarRffm } from "../lib/rffm.mts";

// Lotes pequeños. Los equipos del mismo grupo comparten la lectura pública.
export default async () => {
  if (!supabaseActivo()) return new Response("sin Supabase");
  const limite = encodeURIComponent(new Date(Date.now()-6*3600000).toISOString());
  const pendientes = await rest(`rffm_equipos?select=equipo,seleccion&intento=lt.${limite}&order=intento.asc&limit=4`);
  const grupos = new Map<string,any[]>();
  for (const v of pendientes) {
    const k=v.seleccion.grupo;
    if (!grupos.has(k)) grupos.set(k,[]);
    grupos.get(k)!.push(v);
  }
  await Promise.all([...grupos.values()].map(async lote => {
    for (const v of lote) {
      try {
        await rest(`rffm_equipos?equipo=eq.${encodeURIComponent(v.equipo)}`,{method:"PATCH",body:{intento:new Date().toISOString()},prefer:"return=minimal"});
        await sincronizarRffm(v.equipo,v.seleccion,null);
      } catch { console.warn("[RFFM] Calendario no actualizado. Se conserva la última copia."); }
    }
  }));
  return new Response("ok");
};
export const config = { schedule: "*/10 * * * *" };
