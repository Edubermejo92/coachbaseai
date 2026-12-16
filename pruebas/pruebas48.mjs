import assert from "node:assert/strict";
import { categoriasInicio, resumenCalendario } from "../src/inicioClubDatos.js";
import { login, call } from "./run.mjs";

const equipos = [
  {rec:"recIB", name:"Infantil B", clubRec:"recCLUBA"},
  {rec:"recSEN", name:"Senior A", clubRec:"recCLUBA"},
  {rec:"recOTRO", name:"Infantil A", clubRec:"recCLUBB"},
];
const categorias = [{rec:"recIB",nombre:"Infantil B"}, {rec:"recIA",nombre:"Infantil A"}];
assert.deepEqual(categoriasInicio(categorias,equipos,"recCLUBA",equipos[0]).map(x=>x.rec), ["recIA","recIB","recSEN"]);
assert.deepEqual(categoriasInicio([],equipos,"recCLUBA",equipos[2]).map(x=>x.rec), ["recIB","recSEN"]);
assert.deepEqual(categoriasInicio([],equipos,"",null), []);
const partido = {home:"Local", away:"Rival",date:"2026-10-10",hg:0,ag:0};
const proximo = {...partido, date:"2026-10-11",hg:"",ag:""};
assert.deepEqual(resumenCalendario([proximo,partido,{...proximo,date:"2026-10-10",j:"PT"}],"2026-10-10"), {anterior:partido,proximo});
assert.equal(resumenCalendario([{...partido,ag:""}],"2026-10-11").anterior,undefined);

const token = await login("club@a.com");
const cambiar = (token,teamRec) => call("", {method:"POST",token,body:{action:"cambiarEquipo",teamRec}});
const cambio = await cambiar(token,"recSEN");
assert.equal(cambio.body.team?.name, "Senior A");
assert.equal(cambio.body.team?.clubRec, "recCLUBA");
assert.ok(cambio.body.token);
const opciones = {token:cambio.body.token};
assert.equal((await call("?res=yo",opciones)).body.user.team.rec,"recSEN");
assert.equal((await call("?res=jugadores&team=recSEN",opciones)).body.records.length,19);
assert.equal((await call("?res=partidos&team=recSEN",opciones)).body.records.length,1);
assert.equal((await cambiar(opciones.token,"recOTRO")).status,403);
assert.equal((await call("?res=yo",opciones)).body.user.team.rec,"recSEN");
const infantil = await cambiar(opciones.token,"recIB");
assert.equal(infantil.body.team.name,"Infantil B");
assert.deepEqual((await call("?res=jugadores&team=recIB",{token:infantil.body.token})).body.records,[]);
console.log("15 correctas · 0 fallos");
