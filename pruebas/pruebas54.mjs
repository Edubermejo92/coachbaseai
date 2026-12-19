import assert from "node:assert/strict";
import {accionesDisponibles, etiquetasRapidas} from "../src/accionesRapidas.js";
import {estadoPlanClub, PLANES} from "../netlify/lib/planesClub.js";
import {call,login,fake,T} from "./run.mjs";

let correctas = 0;
const igual=(a,b)=>{assert.deepEqual(a,b);correctas++;};
const base = {role:"entrenador",team:{rec:"recSEN"}};
const acciones=(s={},op={})=>accionesDisponibles({session:{...base,...s},can:()=>true,
  visibles:["jugadores","entrenamiento","asistencia","lesiones","equipos"],
  bloqueada:()=>false,propuesta:false,limite:30,total:5,...op});
const lista=(...args)=>acciones(...args).map(a=>a.id);
igual(lista(),["alta","entreno","lesion","lista","baja"]);
for (const s of [{pendingApproval:true},{email:"demo"},{role:"jugador"},{role:"familia"},{team:{}}]) igual(lista(s),[]);
igual(lista({role:"master",team:{}}),["club"]);
igual(lista({role:"segundo"},{propuesta:true}).includes("baja"),false);
igual(lista({role:"master"},{can:p=>p==="master"}),["club"]);
igual(lista({},{visibles:["lesiones"]}),["lesion"]);
igual(acciones({},{total:30,bloqueada:k=>k==="entrenamiento"}).filter(a=>a.pro).map(a=>a.id),["alta","entreno"]);
for (const lang of ["es","en","fr","de","pt"]) igual(Object.values(etiquetasRapidas(lang)).every(Boolean),true);
igual(estadoPlanClub([{estado:"active",precio:PLANES.temporada}]),"sin");
igual(estadoPlanClub([{estado:"cancelada",precio:PLANES.club_l}]),"sin");
igual(estadoPlanClub([{estado:"trialing",precio:PLANES.club_s}]),"prueba");
igual(estadoPlanClub([{estado:"active",precio:"otro"}]),"desconocido");
const master = await login("ebldigital92@gmail.com"), entrenador = await login("ent@a.com");
const admin = (token,clubRec="recCLUBA")=>call("",{method:"POST",token,body:{action:"clubAdmin",clubRec}});
igual((await admin(entrenador)).status,403);
igual((await admin(master)).body.planClub,"sin");
const sus=async(id,precio,email)=>{
  if (fake.pg) {
    await fake.pg.query("insert into suscripciones(id,email,estado,price_id) values ($1,$2,'Activa',$3)",[id,email,precio]);
    await fake.refrescar();
  } else fake.db[T.SUSCRIPCIONES].push({id,fields:{fldVivShmbaSNuCcC:email,fldKsbWLFhmwWGjjX:"Activa",fldCnl3Bf54HU6N8b:precio}});
};
await sus("recIndividual",PLANES.mensual,"ent@a.com");
igual((await admin(master)).body.planClub,"sin");
await sus("recClubPro",PLANES.club_m,"club@a.com");
igual((await admin(master)).body.planClub,"pro");
igual((await admin(master,"recCLUBB")).body.planClub,"sin");
console.log(correctas+" correctas · 0 fallos");
