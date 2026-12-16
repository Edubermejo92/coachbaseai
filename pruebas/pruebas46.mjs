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
let disponible=true;
const goleadores={season:{cod_temporada:"22"},idGameType:"1",competition:{codigo:"123"},
  group:{codigo:"456",clasificacion_goleadores:"1"},scorers:{estado:"1",goles:[
    {codigo_equipo:"11",codigo_jugador:"101",jugador:"1, Jugador",goles:"2",partidos_jugados:"1"},
    {codigo_equipo:"12",codigo_jugador:"104",jugador:"3, Jugador",goles:"7"},
    {codigo_equipo:"11",codigo_jugador:"102",jugador:"2 López, Jugador",goles:"1"},
    {codigo_equipo:"11",codigo_jugador:"103",jugador:"2 García, Jugador",goles:"2"},
  ]}};
const calendar={estado:"1",temporada:"2026-27",competicion:"Infantil",grupo:"Grupo 2",rounds:[{codjornada:"1",equipos:[juego]}]};
globalThis.fetch=async (url,ops)=>{
  const u=new URL(String(url));
  if (u.origin!=="https://www.rffm.es") return anterior(url,ops);
  if (u.pathname==="/api/competitions") return Response.json([{codigo:"123",minutos_juego:"70",numero_partes:"2"}]);
  if (u.pathname==="/competicion/clasificaciones") {
    assert.equal(u.searchParams.get("jornada"),"1");
    const standings=disponible ? {estado:"1",codigo_competicion:"123",codigo_grupo:"456",jornada:"1",
      clasificacion:[{codequipo:"11",jugados:"1",ganados:"0",empatados:"0",perdidos:"1",
        goles_a_favor:"0",goles_en_contra:"2",posicion:"9",puntos:"0"}]} : null;
    return new Response(`<script id="__NEXT_DATA__">${JSON.stringify({props:{pageProps:{season:goleadores.season,idGameType:"1",standings}}})}</script>`);
  }
  if (u.pathname==="/competicion/goleadores") {
    if (!disponible) return new Response(null,{status:503});
    return new Response(`<script id="__NEXT_DATA__">${JSON.stringify({props:{pageProps:goleadores}})}</script>`);
  }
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
  const tabla=async()=> (await call(ruta+"&goleadores=1",{token})).body.goleadores;
  const balance=async()=> (await call(ruta+"&goleadores=1",{token})).body.balance;
  const liga=await balance();
  assert.deepEqual([liga.fuente,liga.jugados,liga.posicion,liga.puntos,liga.gc],["clasificacion",1,9,0,2]);
  assert.equal((await call("?res=rffm&team=recOTRO&goleadores=1",{token})).status,403);
  const inicial=await tabla();
  assert.deepEqual(inicial.jugadores,[{id:"recJ0",goles:2,pj:1}]);
  assert.equal(inicial.sinAsignar,3);
  disponible=false;
  const reloj=Date.now;
  Date.now=()=>reloj()+360000;
  try { assert.equal((await post("actualizar")).body.total,1); }
  finally {Date.now=reloj;}
  assert.deepEqual(await tabla(),inicial);
  const copia=await balance();
  assert.deepEqual([copia.fuente,copia.jugados,copia.perdidos,copia.gf,copia.gc],["calendario",1,1,0,2]);
  assert.equal((await post("actualizar")).body.total,1);
  assert.equal((await call(ruta,{token})).body.vinculo.seleccion.parte,35);
  const partidos=async()=> (await call("?res=partidos&team=recSEN",{token})).body.records.filter(p=>p.Referencia==="RFFM:L:10000001:35");
  assert.equal((await partidos()).length,1);
  assert.equal((await call(ruta,{token,method:"DELETE"})).body.ok,true);
  assert.equal((await post("actualizar")).status,409);
  assert.equal((await partidos()).length,1);
  assert.equal((await call(ruta+"&goleadores=1",{token})).body,null);
  console.log("18 correctas");
} finally { globalThis.fetch=anterior; }
