import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { crearPg } from "./pg.mjs";

const b = await build({entryPoints:["netlify/lib/rffm.mts"],bundle:true,format:"esm",platform:"node",write:false});
const r = await import("data:text/javascript;base64,"+Buffer.from(b.outputFiles[0].contents).toString("base64"));
const datos = { estado:"1", rounds:[{codjornada:"1",equipos:[
  {codigo_equipo_local:"111",codigo_equipo_visitante:"112",equipo_local:"Club A",equipo_visitante:"Club B",fecha:"22-11-2026",hora:"19:00",codacta:"100",goles_casa:"0",goles_visitante:""},
]}]};
assert.equal(r.minutosParte({minutos_juego:"70",numero_partes:"2"}),35);
assert.equal(r.minutosParte({minutos_juego:"40",numero_partes:"4"}),null);
const cal = r.extraerCalendario(datos);
assert.equal(cal.equipos.length,2);
assert.equal(cal.partidos[0].gl,0);
assert.equal(cal.partidos[0].gv,null);
assert.equal(cal.partidos[0].fecha,"2026-11-22");
assert.throws(()=>r.extraerCalendario({estado:"1",rounds:[]}));
await assert.rejects(()=>r.opcionesRffm(new URLSearchParams("lista=grupos&competicion=abc")));
if (process.env.RFFM_SAMPLE) {
  const html=readFileSync(process.env.RFFM_SAMPLE,"utf8");
  const real=r.extraerCalendario(JSON.parse(html.match(/id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)[1]).props.pageProps.calendar);
  console.log("Muestra",real.equipos.length,real.partidos.length);
  assert(real.partidos.length>0);
}
if (process.env.PRUEBAS_SUPABASE!=="1") { console.log("8 correctas");process.exit(0); }
const db=await crearPg();
await db.exec(`insert into public.equipos(id) values ('recTEST'); insert into public.usuarios(id,estado,prueba_hasta) values('recENT','Activo',current_date+1);`);
const v={temporada:"22", grupo:"332", equipo:"111"};
const sync=async(m,user=null)=> (await db.query("select public.rffm_sincronizar('recTEST',$1,$2,$3) as r",[JSON.stringify(v),user,JSON.stringify([m])])).rows[0].r;
const partido=cal.partidos[0];
assert.equal((await sync(partido)).error,"desconectado");
assert.equal((await sync(partido,"recENT")).total,1);
assert.equal((await sync(partido,"recENT")).error,"ya_vinculado");
await db.exec("update partidos set hora='20:00'");
await sync({...partido,hora:"21:00",fecha:"2026-11-28",gl:2,gv:1});
assert.deepEqual((await db.query("select hora,fecha::text,goles_local::integer from partidos")).rows,[{hora:"20:00",fecha:"2026-11-28",goles_local:2}]);
assert.equal((await db.query("select cardinality(partidos) as n from equipos")).rows[0].n,1);
await db.exec("delete from rffm_equipos");
assert.equal((await sync(partido)).error,"desconectado");
assert.equal((await db.query("select count(*)::int as n from partidos")).rows[0].n,1);
await db.close();
console.log("15 correctas");
