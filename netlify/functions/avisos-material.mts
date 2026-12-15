// Separado del cron deportivo. La hora local se confirma en revisarMaterial.
import { supabaseActivo } from "../lib/supabase-airtable.mts";
import { revisarMaterial } from "../lib/avisos.mts";

export default async () => {
  if (supabaseActivo()) console.log("[material] enviados", await revisarMaterial());
  return new Response("ok");
};

export const config = { schedule: "*/10 16,17 * * 3" };
