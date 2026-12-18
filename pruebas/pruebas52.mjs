import assert from "node:assert/strict";
import { etiquetaPdf, opcionesPdf, seccionesPdf, textosPdf } from "../src/misDatos.js";

const s = {name:"Leo Álvarez Díaz", role:"jugador", email:"leo@example.org", token:"privado", team:{name:"Equipo",rec:"rec1",clave:"privado"}};
const perfil = {s,lang:"es",t:k=>k,rol:k=>k,atajos:[],asistencia:e=>e};
const linked = {hijo:{Nombre:s.name, Dorsal:4, "Aviso medico":"privado"},partidos:[
  {convocado:true,rival:"Rival",us:0,them:0,minutos:null,goles:0,tarjetas:0},
  {convocado:true,rival:"Rival",us:0,them:null,minutos:0}
],asistDias:[{d:"2026-01-03",e:"presente"}]};
const tabs = ["entrenamiento","calendario"];
const staff = {...s,role:"entrenador"};
assert.deepEqual(opcionesPdf(s,tabs),["linked"]);
assert.deepEqual(opcionesPdf({...s,role:"familia"},tabs),["linked"]);
assert.deepEqual(opcionesPdf(staff,tabs),["calendar","training"]);
assert.deepEqual(opcionesPdf({...staff,pendingApproval:true},tabs),[]);
assert.deepEqual(opcionesPdf({...staff,team:null},tabs),[]);
assert.deepEqual(opcionesPdf(staff,["calendario"]),["calendar"]);
const familiar = seccionesPdf(perfil,{linked,calendar:[{Local:"privado"}]});
assert.doesNotMatch(JSON.stringify(familiar),/privado|Álvarez|Díaz|rec1/);
assert.equal(familiar[2].rows[0][1],"Leo Á.");
assert.deepEqual(familiar[3].rows.map(r=>[r[2],r[4]]),[["0 – 0","—"],["—","0"]]);
assert.equal(seccionesPdf(perfil).length,2);
assert.equal(seccionesPdf(perfil,{linked:{...linked,pendiente:true}}).length,3);
const tecnico = seccionesPdf({...perfil,s:staff},{linked,calendar:[{Jornada:"PT",Local:"privado"},{Local:"A",Visitante:"B"}],
  training:[{Plantilla:true},{Fecha:"2026-10-19",Duracion:60,Bloques:"privado"}]});
assert.doesNotMatch(JSON.stringify(tecnico),/privado|Rival/);
assert.equal(tecnico[2].rows[0][4],"—");
assert.deepEqual(tecnico[3].rows,[["19/10/2026","—","60 min"]]);
for (const lang of ["es","en","pt","fr","de"]) {
  assert.ok(textosPdf[lang].download.includes("PDF"));
  assert.ok(etiquetaPdf(lang,["linked"]));
}
console.log("24 correctas · 0 fallos");
