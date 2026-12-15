import { useEffect, useState } from "react";
import PanelClub from "./PanelClub.jsx";

const fuente = "https://www.rffm.es/competicion/resultados-y-jornadas";
const campos = ["temporada","tipojuego","competicion","grupo","equipo"];
const etiquetas = ["Temporada","Modalidad","Competición","Grupo","Equipo oficial"];
const listas = ["temporadas","modalidades","competiciones","grupos","equipos"];

export default function Rffm({ equipo, club, nombre, f7, inicio, pro, color, solicitar, alActualizar }) {
  const clave = "cb_rffm_oculto:" + equipo;
  const [oculto, ocultar] = useState(() => { try { return !!localStorage.getItem(clave); } catch { return false; } });
  const [v, vincular] = useState(undefined);
  const [abierto, abrir] = useState(false);
  const [datos, guardar] = useState({});
  const [s, elegir] = useState({});
  const [cargando, ocupado] = useState(false);
  const [error, avisar] = useState("");
  const [reintento, repetir] = useState(0);
  const [guardando, bloquear] = useState(false);
  const [panel, verPanel] = useState(false);
  const base = "?res=rffm&team=" + encodeURIComponent(equipo);
  const indice = !datos.temporadas ? 0 : !s.competicion ? 2 : !s.grupo ? 3 : 4;
  const peticion = v === undefined ? base : !abierto || v ? "" : base + "&" + new URLSearchParams({
    lista: indice ? listas[indice] : "base",
    ...Object.fromEntries(campos.slice(0,indice).map(k=>[k,s[k]])),
  });

  useEffect(() => {
    if (!peticion) return;
    let vivo = true;
    ocupado(true); avisar("");
    solicitar(peticion).then(d => {
      if (!vivo) return;
      if (peticion === base) { vincular(d.vinculo); return; }
      if (!indice) {
        if (!d.temporadas?.length || !d.modalidades?.length) throw new Error();
        guardar(d);
        elegir({temporada:d.temporadas[0].codigo,tipojuego:f7 ? "2" : "1"});
      } else {
        guardar(prev=>({...prev,[listas[indice]]:d}));
        if (!d.length) avisar("Sin datos para esta selección. Prueba otro grupo o competición.");
      }
    }).catch(()=>{ if (vivo) avisar("No se pudo consultar la RFFM. Tu calendario sigue intacto."); })
      .finally(()=>{ if (vivo) ocupado(false); });
    return () => { vivo=false; };
  },[peticion,reintento]);

  async function cambiar(accion) {
    if (guardando) return;
    if (accion === "desconectar" && !window.confirm("¿Detener la sincronización? Los partidos guardados se conservarán.")) return;
    bloquear(true); avisar("");
    try {
      const d = await solicitar(base, accion === "desconectar" ? {method:"DELETE"} : {
        method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({accion,seleccion:s}),
      });
      if (d.error) throw new Error();
      vincular(accion==="desconectar" ? null : d);
      abrir(false);
      if (accion!=="desconectar") alActualizar(equipo);
    } catch { avisar("No se ha podido confirmar el cambio. Vuelve a abrir Calendario para comprobar el vínculo."); }
    finally { bloquear(false); }
  }
  if (inicio && (v === undefined || (!v && oculto))) return null;
  if (v === undefined && !error) return null;
  const oficial = datos.equipos?.find(x=>x.codigo===s.equipo);
  const boton = "px-3 py-2 min-h-11 rounded-xl text-sm font-semibold";
  const fuerte = {background:color.mando,color:color.sobre};
  return <section className="col-span-full min-w-0 border rounded-2xl p-4 space-y-3" style={{background:color.panel,color:color.chalk,borderColor:color.line}}>
    <div className="flex items-center justify-between flex-wrap gap-2">
      <div className="min-w-0">
        <h3 className="text-sm font-bold">{v?"Panel del club · RFFM":"Calendario RFFM"}</h3>
        <p className="text-xs break-words" style={{color:color.dim}}>{club} · {nombre}</p>
      </div>
      {v && <button className={boton} style={fuerte} aria-haspopup="dialog" onClick={()=>verPanel(true)}>Ver panel del club</button>}
      {v === null && <button className={boton} style={fuerte} aria-expanded={abierto} disabled={guardando}
        onClick={()=>{ abrir(!abierto); avisar(""); }}>{abierto?"Cerrar":"Vincular equipo"}</button>}
      {inicio && !abierto && !v && <button className={boton} onClick={()=>{
        ocultar(true); try { localStorage.setItem(clave,"1"); } catch {}
      }}>Ahora no</button>}
    </div>
    {v && panel && <PanelClub club={club} equipo={nombre} color={color}
      consultar={()=>solicitar(base+"&panel=1",{cache:"no-store"})} cerrar={()=>verPanel(false)} />}
    {v && (!inicio || v.omitidos!==undefined) && <>
      <div className="text-sm"><strong>{v.seleccion.nombre}</strong><br/>{v.seleccion.titulo}</div>
      {v.seleccion.parte && <p className="text-sm">Duración oficial · 2 × {v.seleccion.parte} min</p>}
      <p className="text-xs">{v.total} partidos sincronizados · {new Date(v.actualizado).toLocaleString("es-ES")}</p>
      {!!v.omitidos && <p className="text-xs">{v.omitidos} omitidos por coincidencias con partidos guardados o por el límite del plan.</p>}
      <div className="flex gap-2 flex-wrap">
        <button className={boton} style={fuerte} disabled={guardando} onClick={()=>cambiar("actualizar")}>Actualizar ahora</button>
        <button className={boton} disabled={guardando} onClick={()=>cambiar("desconectar")}>Desvincular</button>
      </div>
    </>}
    {abierto && !v && <div className="grid gap-3 sm:grid-cols-2">
      {campos.map((k,i)=>datos[listas[i]] && <label key={k} className="min-w-0 text-xs font-semibold">
        {etiquetas[i]}
        <select disabled={guardando} className="block mt-1 border rounded-xl min-h-12 w-full px-2 text-base" style={{background:color.panel2,color:color.chalk,borderColor:color.line}}
          value={s[k] || ""} onChange={e=>{
            const corte=Math.max(2,i+1);
            guardar(Object.fromEntries(listas.slice(0,corte).map(l=>[l,datos[l]])));
            elegir({...Object.fromEntries(campos.slice(0,corte).map(f=>[f,s[f]])),[k]:e.target.value});
          }}>
          {i>=2 && <option value="" disabled>Selecciona…</option>}
          {datos[listas[i]].map(x=><option key={x.codigo} value={x.codigo} disabled={x.total===0}>{x.nombre}</option>)}
        </select>
      </label>)}
      {oficial && <div className="col-span-full text-sm space-y-3">
        <p><strong>{oficial.nombre}</strong> · {oficial.total} partidos con fecha. Verifica la letra del equipo antes de confirmar.</p>
        <button className={boton} style={fuerte} disabled={guardando || cargando || !oficial.total} onClick={()=>cambiar("conectar")}>Confirmar y sincronizar</button>
      </div>}
    </div>}
    {(cargando || guardando) && <p role="status" className="text-sm">Consultando calendario…</p>}
    {error && <p role="alert" className="text-sm">{error} {peticion && <button className={boton+" underline"} onClick={()=>repetir(n=>n+1)}>Reintentar</button>}</p>}
    {((v && !inicio) || abierto) && <p className="text-xs leading-relaxed" style={{color:color.dim}}>
      <a className="underline" href={v?.seleccion.enlace || fuente} target="_blank" rel="noopener noreferrer">RFFM</a> · Fechas, horas, campos y resultados. Revisión automática cada 6 h aproximadamente.
      {!pro && " El plan gratuito admite 5 partidos en total, con prioridad para los próximos."}
      {" "}El calendario público no incluye minutos individuales. Regístralos en Modo partido.
    </p>}
  </section>;
}
