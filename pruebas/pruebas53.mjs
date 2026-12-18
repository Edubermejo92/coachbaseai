import assert from "node:assert/strict";
import { login, call } from "./run.mjs";
import { claveFavoritos, crearFavoritos } from "../src/favoritosEntreno.js";

// Simula solo el transporte de Netlify Blobs. La función usa el SDK real.
const almacen = new Set();
const fetchPrevio = globalThis.fetch;
globalThis.netlifyBlobsContext = Buffer.from(JSON.stringify({
  siteID:"sitio", token:"prueba", edgeURL:"https://blobs.test", uncachedEdgeURL:"https://blobs.test"
})).toString("base64");
globalThis.fetch = async (input,opts) => {
  const u = new URL(String(input));
  if (u.hostname !== "blobs.test") return fetchPrevio(input,opts);
  if (!u.pathname.includes("favoritos-entreno")) return new Response(null,{status:404});
  const key = decodeURIComponent(u.pathname.split("favoritos-entreno/")[1] || "");
  if (opts.method==="put") almacen.add(key);
  else if (opts.method==="delete") almacen.delete(key);
  else {
    const prefix = u.searchParams.get("prefix");
    return Response.json({blobs:[...almacen].filter(k=>k.startsWith(prefix)).map(key=>({key}))});
  }
  return new Response(null,{status:200});
};
const ent = await login("ent@a.com"), dir = await login("dir@a.com"), otro = await login("dir@b.com");
const crear = async compartida => (await call("?res=plantillas", {method:"POST",token:ent,body:{
  nombre:"Sesión",bloques:[{name:"Rondo",dur:15}],duracion:15,teamRec:"recSEN",clubRec:"recCLUBA",plantilla:compartida,compartida
}})).body.rec;
const sesion = await crear(false), compartida = await crear(true);
const fav = (token,team="recSEN",rec,marcado=true)=>call("?res=favoritos-entreno&team="+team, {
  token, ...(rec ? {method:"POST",body:{rec,marcado,usuario:"recDIR"}} : {})
});
assert.equal((await fav("")).status,401);
assert.equal((await fav(otro)).status,403);
assert.equal((await fav(ent,"recSEN","bad/id")).status,400);
assert.equal((await fav(ent,"recSEN",sesion)).status,200);
assert.equal((await fav(ent,"recSEN",sesion)).status,200);
assert.deepEqual((await fav(ent)).body.ids,[sesion]);
assert.deepEqual((await fav(dir)).body.ids,[]);
assert.equal((await fav(dir,"recIB",sesion)).status,404);
assert.equal((await fav(dir,"recIB",compartida)).status,200);
assert.deepEqual((await fav(dir,"recIB")).body.ids,[compartida]);
assert.deepEqual((await fav(dir)).body.ids,[]);
assert.equal((await fav(ent,"recSEN",sesion,false)).status,200);
assert.deepEqual((await fav(ent)).body.ids,[]);
assert.deepEqual((await fav(dir,"recIB")).body.ids,[compartida]);
globalThis.fetch = fetchPrevio;
delete globalThis.netlifyBlobsContext;

globalThis.window = new EventTarget();
globalThis.localStorage = {getItem(k){return this[k]},setItem(k,v){this[k]=v}};
const clave = (userId,rec)=>claveFavoritos({userId,team:{rec}});
const key = clave("user","A");
assert.notEqual(key,clave("user","B"));
assert.notEqual(key,clave("otro","A"));
let leer, guardar;
const turn = ()=>new Promise(resolve=>setTimeout(resolve,0));
const cambios = [];
const local = crearFavoritos(key, async cambio=>{
  if (!cambio) return new Promise(r=>{leer=r});
  cambios.push(cambio);
  if (cambios.length===1) await new Promise(r=>{guardar=r});
  return true;
},()=>{});
const salir = local.iniciar();
local.marcar("uno",true);
leer(["dos"]); await turn();
assert.ok(local.tiene("uno") && local.tiene("dos"));
local.marcar("uno",false);
guardar(); await turn();
assert.deepEqual(cambios.map(x=>x.marcado),[true,false]);
assert.deepEqual(local.lista([{rec:"uno"},{rec:"dos"}]),[{rec:"dos"}]);
assert.deepEqual(local.lista([]),[]);
salir();
const sinRed = crearFavoritos(key, async ()=>{throw Error("offline")},()=>{});
const parar = sinRed.iniciar();
sinRed.marcar("tres",true);
await turn();
assert.equal(sinRed.pendiente(),true);
parar();
const reconectar = crearFavoritos(key, async c=>c ? true : ["dos"],()=>{});
const fin = reconectar.iniciar();
await turn();
assert.ok(reconectar.tiene("tres") && !reconectar.pendiente());
fin();
console.log("22 correctas · 0 fallos");
