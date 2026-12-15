/* Recorrido autenticado desde la elección del equipo, sin tráfico a la RFFM. */
import assert from "node:assert/strict";
if (process.env.PRUEBAS_SUPABASE !== "1") {
  console.log("0 correctas");
  process.exit(0);
}
const {login,call}=await import("./run.mjs");
const token=await login("ent@a.com");
const anterior=globalThis.fetch;
const juego={codigo_equipo_local:"11",codigo_equipo_visitante:"12",equipo_local:"Club A",equipo_visitante:"Club B",
  fecha:"07-11-2026",hora:"11:00",codacta:"10000001",goles_casa:"0",goles_visitante:"2"};
const query={temporada:"22",tipojuego:"1",competicion:"123",grupo:"456"};
const seleccion={...query,equipo:"11"};
const calendar={estado:"1",temporada:"2026-27",competicion:"Infantil",grupo:"Grupo 2",rounds:[{codjornada:"1",equipos:[juego]}]};
globalThis.fetch=async (url,ops)=>{
  const u=new URL(String(url));
  if (u.origin!=="https://www.rffm.es") return anterior(url,ops);
  if (u.pathname==="/api/competitions") return Response.json([{codigo:"123",minutos_juego:"70",numero_partes:"2"}]);
  assert.equal(u.pathname,"/competicion/calendario");
  return new Response(`<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({props:{pageProps:{query,calendar}}})}</script>`);
};
const ruta="?res=rffm&team=recSEN";
const post=accion=>call(ruta,{token,method:"POST",body:{accion,seleccion}});
try {
  assert.equal((await call(ruta)).status,401);
  assert.equal((await call("?res=rffm&team=recOTRO",{token})).status,403);
  assert.equal((await call(ruta+"&lista=equipos&"+new URLSearchParams(query),{token})).body.length,2);
  assert.equal((await post("conectar")).body.total,1);
  assert.equal((await post("actualizar")).body.total,1);
  assert.equal((await call(ruta,{token})).body.vinculo.seleccion.parte,35);
  const partidos=async()=> (await call("?res=partidos&team=recSEN",{token})).body.records.filter(p=>p.Referencia==="RFFM:L:10000001:35");
  assert.equal((await partidos()).length,1);
  assert.equal((await call(ruta,{token,method:"DELETE"})).body.ok,true);
  assert.equal((await post("actualizar")).status,409);
  assert.equal((await partidos()).length,1);
  console.log("10 correctas");
} finally { globalThis.fetch=anterior; }
