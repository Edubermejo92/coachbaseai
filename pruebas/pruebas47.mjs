import assert from "node:assert/strict";
import { login, call } from "./run.mjs";
import { clasificar } from "../src/sincro.js";

const token=await login("ent@a.com"), otro=await login("dir@b.com"), director=await login("dir@a.com");
const ruta="?res=plantillas";
const alta={teamRec:"recSEN",clubRec:"recCLUBA",plantilla:false,nombre:"Sesión",fecha:"2026-12-16",hora:"18:30",
  objetivo:"Salida de balón",duracion:75,bloques:[{id:1,name:"Rondo",dur:75,materials:["Conos"],ficha:{pasos:["Pase"]}}]};
const crear=body=>call(ruta,{method:"POST",token,body});
const leer=async()=>(await call(ruta+"&team=recSEN",{token})).body.records;
const {rec}=(await crear(alta)).body;
const plantilla=(await crear({...alta,plantilla:true})).body.rec;
const inicial=await leer();
const editada={...alta,objetivo:"Presión",nombre:"Sesión actualizada",fecha:"2026-12-17",hora:"19:00",duracion:60,
  bloques:[{...alta.bloques[0],dur:60}]};
const url=id=>ruta+"&editarSesion=1&team=recSEN&id="+id;
const patch=(body,autor=token,id=rec)=>call(url(id),{method:"PATCH",token:autor,body});
assert.ok(rec && plantilla);
assert.equal(clasificar("/.netlify/functions/airtable"+url(rec),"PATCH","{}"),null);
assert.equal((await patch(editada,otro)).status,403);
assert.equal((await patch(editada,token,plantilla)).status,403);
assert.equal((await patch({...editada,fecha:"2026-02-31"})).status,400);
assert.equal((await patch({...editada,duracion:35})).status,400);
assert.equal((await patch({...editada,hora:"25:10"})).status,400);
assert.equal((await patch(editada)).status,200);
const filas=await leer(), s=filas.find(p=>p.rec===rec);
assert.equal(filas.length,inicial.length);
assert.equal(s.fecha,editada.fecha);
assert.equal(s.hora,editada.hora);
assert.equal(s.objetivo,editada.objetivo);
assert.deepEqual(JSON.parse(s.bloques),editada.bloques);
assert.equal(s.duracion,60);
assert.equal((await patch({...editada,bloques:[],hora:""},director)).status,200);
assert.equal((await leer()).find(p=>p.rec===rec).hora,"");
console.log("16 correctas");
