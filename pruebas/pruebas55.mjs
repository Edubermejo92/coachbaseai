import assert from "node:assert/strict";
import {periodosPlan, crearPlan, meses} from "../src/objetivos.js";

const base = {pre:true, dias:[1,3,5], inicio:"2027-08-02", anio:2027, min:75,
  objetivo:"Reaccionar tras pérdida", fechas:["2027-08-04","2027-09-11","2028-01-22"],
  nombres:{fisico:"Físico",tactico:"Táctico",tecnico:"Técnico",abp:"ABP",mental:"Mental"}};
let n=0;
for (const lang of ["es","en","de","fr","pt"]) {
  for (const areas of [["fisico"],["tecnico","mental"],Object.keys(base.nombres)]) {
    for (const semanas of [1,2,4,12]) {
      const op = {...base,lang,areas,semanas};
      const ps=periodosPlan(op);
      const doc=crearPlan(op,ps);
      assert.equal(doc.semanas.length,semanas);
      assert.deepEqual(new Set(ps.flatMap(p=>p.pilares)),new Set(areas));
      assert.equal(doc.semanas[0].sesiones[0].rpe,"3");
      assert.equal(doc.semanas[0].sesiones[1].fecha,"2027-08-06");
      assert.equal(doc._objetivo,base.objetivo);
      for (const w of doc.semanas) {
        assert.ok(w.idea && w.indicador);
        for (const s of w.sesiones) {
          assert.ok(!base.fechas.includes(s.fecha) && s.fecha>=w.desde && s.fecha<=w.hasta);
          assert.equal(s.bloques.reduce((sum,[,m])=>sum+m,0),75);
          assert.ok(s.nombre && s.prioridad && s.bloques.every(([b,m])=>b && m>0));
        }
      }
      n++;
    }
    const op={...base,pre:false,areas,lang};
    const ps=periodosPlan(op);
    const plan=crearPlan(op,ps);
    assert.deepEqual(ps.map(p=>p.partidos),[1,0,0,0,1,0,0,0,0,0]);
    assert.ok(meses.every(k=>plan[k].indicador && plan[k].objetivo && plan[k].tarea));
    assert.doesNotMatch(JSON.stringify(plan),/Chamart|Vergara|Infantil B/i);
    const datos=ps.map((_,i)=>({objetivo:"O"+i,tarea:"T"+i,indicador:"I"+i}));
    assert.equal(crearPlan(op,ps,datos)[6].indicador,"I9");
    n++;
  }
}
console.log(n+" planes verificados · 0 fallos");
