import { useEffect, useRef, useState } from "react";
import { textosNavegacion } from "./navegacion.js";
import "./navegacion.css";

function Flecha({ abierta = false }) {
  return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" style={{ transform: abierta ? "rotate(90deg)" : undefined }}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </svg>;
}

export function AjustesNavegacion({ modelo, historial, cambiar, Icono, label, lang }) {
  const txt = textosNavegacion(lang);
  const { opciones, personalizado } = modelo;
  if (opciones.length < 2) return null;
  const mover = (i, j) => {
    const copia = [...opciones];
    [copia[i], copia[j]] = [copia[j], copia[i]];
    cambiar("fijar", copia);
  };
  return (
    <section className="cb-nav-settings">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-sm">{txt.titulo}</h3>
        <button className="text-xs underline min-h-11" onClick={() => cambiar("fijar", personalizado ? null : opciones)}>
          {personalizado ? txt.reset : txt.fijar}
        </button>
      </div>
      <p className="text-xs mb-3">{txt.ayuda}</p>
      {(historial.antes.length > 0 || historial.despues.length > 0) && (
        <div className="flex gap-2 text-sm mb-2">
          {["deshacer", "rehacer"].map(accion => (
            <button key={accion} type="button" className="min-h-11 flex-1 border rounded-xl"
              disabled={!(accion === "deshacer" ? historial.antes : historial.despues).length}
              onClick={() => cambiar(accion)}>{txt[accion]}</button>
          ))}
        </div>
      )}
      {personalizado && <ol className="overflow-y-auto max-h-60">
        {opciones.map((k, i) => (
          <li key={k} className="flex items-center gap-1 px-2 text-sm" data-fijo={i < 4}>
            <Icono n={k} s={17} />
            <span className="flex-1 truncate ml-1">{label(k)}</span>
            <button disabled={!i} aria-label={txt.subir + " " + label(k)} onClick={() => mover(i, i - 1)}>↑</button>
            <button disabled={i === opciones.length - 1} aria-label={txt.bajar + " " + label(k)} onClick={() => mover(i, i + 1)}>↓</button>
          </li>
        ))}
      </ol>}
    </section>
  );
}

// Un diálogo nativo mantiene el foco en el menú, deja la página inerte y admite Escape.
function PanelMovil({ titulo, cerrar, etiquetaCerrar, children, barra, icono }) {
  const cuerpo = useRef(null);
  useEffect(() => { cuerpo.current.scrollTop = 0; }, [titulo]);
  const ref = useRef(null);
  useEffect(() => {
    const panel = ref.current;
    panel.showModal();
    return () => panel.close();
  }, []);
  return (
    <dialog ref={ref} className="cb-nav-sheet" aria-labelledby="cb-group-title" onCancel={cerrar}
      onClick={(event) => { if (event.target === ref.current) cerrar(); }}>
      <div className="cb-sheet-inner">
        <div className="cb-sheet-title">
          <h2 id="cb-group-title" aria-live="polite">{icono}{titulo}</h2>
          <button onClick={cerrar} aria-label={etiquetaCerrar}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 5l10 10M5 15 15 5" /></svg>
          </button>
        </div>
        <div ref={cuerpo} className="cb-sheet-body">{children}</div>
      </div>
      {barra}
    </dialog>
  );
}

const busqueda = {
  es: ["Buscar en el menú", "No hay secciones con ese nombre"],
  en: ["Search menu", "No matching sections"],
  pt: ["Pesquisar no menu", "Nenhuma secção encontrada"],
  fr: ["Rechercher dans le menu", "Aucune rubrique trouvée"],
  de: ["Menü durchsuchen", "Keine passenden Bereiche"],
};
const normalizar = s => s.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Navegacion({ modelo, tab, ir, t, lang, label, Icono, bloqueada, atajo, avisos,
  onGuia, onCuenta, onAccesos, probarMenu, equipo, pie, categorias }) {
  const txt = textosNavegacion(lang);
  const { portada, grupos, personalizado, fijos, secundarios } = modelo;
  const activo = grupos.find((g) => g.tabs.includes(tab))?.id;
  const [abierto, setAbierto] = useState(activo);
  const [panel, setPanel] = useState(null);
  const disparador = useRef(null);
  const masMovil = useRef(null);
  const masEscritorio = useRef(null);
  useEffect(() => {
    probarMenu.current = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) {
        setAbierto("mas");
        masEscritorio.current?.focus();
      } else {
        disparador.current = masMovil.current;
        setBuscar("");
        setPanel("mas");
      }
    };
    return () => { probarMenu.current = null; };
  }, [probarMenu]);
  const [buscar, setBuscar] = useState("");
  const [pista, vacio] = busqueda[lang] || busqueda.es;
  const filtro = panel === "mas" ? normalizar(buscar) : "";
  const resultados = filtro ? modelo.opciones.filter(k => normalizar(label(k)).includes(filtro)) : [];
  const cerrar = () => { setBuscar(""); setPanel(null); };
  useEffect(() => {
    if (!panel && disparador.current) {
      disparador.current.focus({ preventScroll: true });
      disparador.current = null;
    }
  }, [panel]);
  const grupoPanel = grupos.find((g) => g.id === panel);
  useEffect(() => {
    setAbierto(activo);
    cerrar();
  }, [tab, activo]);
  useEffect(() => {
    const ancha = window.matchMedia("(min-width: 1024px)");
    const alGirar = () => { if (ancha.matches) cerrar(); };
    ancha.addEventListener("change", alGirar);
    return () => ancha.removeEventListener("change", alGirar);
  }, []);

  const destino = (k) => {
    const pro = bloqueada(k);
    return (
      <div className="cb-destination" key={k}>
        <button data-nav-tab={k} aria-current={tab === k ? "page" : undefined}
          onClick={() => { cerrar(); ir(k); }}>
          <Icono n={k} s={20} />
          <span>{label(k)}</span>
          {pro && <small aria-label={t("c.proTab")}>PRO</small>}
        </button>
        {k === "convocatoria" && !pro && atajo(cerrar)}
      </div>
    );
  };
  const herramientas = [
    { nombre: t("p.account"), icono: "cuenta", accion: onCuenta },
    { nombre: t("gu.open"), icono: "guia", accion: onGuia },
    equipo.web && { nombre: txt.web, href: equipo.web },
    equipo.maps && { nombre: txt.mapa, href: equipo.maps },
  ].filter(Boolean);
  const herramienta = h => h.href
    ? <a key={h.nombre} href={h.href} target="_blank" rel="noreferrer">{h.nombre} ↗</a>
    : <button key={h.nombre} onClick={() => { cerrar(); h.accion(); }}><Icono n={h.icono} s={20} />{h.nombre}</button>;
  const utilidades = <div className="cb-nav-tools">{herramientas.map(herramienta)}</div>;
  const extras = filtro ? [
    ...herramientas,
    ...(modelo.opciones.length > 1 ? [{ nombre: txt.titulo, icono: "mas", accion: onAccesos }] : []),
  ].filter(h => normalizar(h.nombre).includes(filtro)) : [];
  const aviso = avisos ? <i className="cb-nav-notice" aria-hidden="true" /> : null;
  const fijosMovil = personalizado ? grupos.filter((g) => g.id === "mas") : grupos;
  const seleccionado = personalizado && !fijos.includes(tab) ? "mas" : activo;
  // Al abrir Más, también los usuarios con accesos fijos pueden alternar
  // grupos. La barra personalizada vuelve intacta al cerrar el panel.
  const barra = (dentro = false) => (
    <nav className="cb-bottom" aria-label={t("c.nav")}>
      {(dentro ? (portada ? [portada] : []) : fijos).map((k) => (
        <button key={k} data-nav-tab={k} aria-label={label(k)} title={label(k)} onClick={() => { cerrar(); ir(k); }}
          aria-current={!panel && tab === k ? "page" : undefined}>
          <Icono n={k} s={23} />
          <span>{label(k)}</span>
        </button>
      ))}
      {(dentro ? grupos : fijosMovil).map((g) => (
        <button key={g.id} ref={!dentro && g.id === "mas" ? masMovil : null} data-nav-group={g.id} data-current={(panel || seleccionado) === g.id}
          aria-expanded={g.id === panel} aria-haspopup="dialog" onClick={e => {
            if (panel === g.id) return cerrar();
            if (!panel) disparador.current = e.currentTarget;
            setBuscar("");
            setPanel(g.id);
          }}>
          <Icono n={g.icono} s={23} />
          <span>{txt[g.id]}</span>
          {g.id === "mas" && aviso}
        </button>
      ))}
    </nav>
  );
  return (
    <>
      <nav className="cb-sidebar" aria-label={t("c.nav")}>
        {portada && destino(portada)}
        {grupos.map((g) => (
          <div className="cb-nav-group" key={g.id}>
            <button ref={g.id === "mas" ? masEscritorio : null} data-nav-group={g.id} aria-expanded={abierto === g.id} aria-controls={"cb-sub-" + g.id}
              data-current={activo === g.id} onClick={() => setAbierto(abierto === g.id ? null : g.id)}>
              <Icono n={g.icono} s={21} />
              <span>{txt[g.id]}</span>
              {g.id === "mas" && aviso}
              <Flecha abierta={abierto === g.id} />
            </button>
            <div className="cb-submenu" id={"cb-sub-" + g.id} hidden={abierto !== g.id}>
              {g.tabs.map(destino)}
              {g.id === "mas" && utilidades}
            </div>
          </div>
        ))}
        <div className="cb-sidebar-foot">{pie}</div>
      </nav>
      <div className="cb-dock">
        {categorias}
        {barra()}
      </div>
      {grupoPanel && (
        <PanelMovil titulo={txt[panel]} cerrar={cerrar} etiquetaCerrar={t("c.closeBtn")}
          barra={barra(true)} icono={<Icono n={grupoPanel.icono} s={21} />}>
          {panel === "mas" && modelo.opciones.length > 4 && (
            <label className="cb-nav-search">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
              </svg>
              <input type="search" aria-label={pista} placeholder={pista} value={buscar}
                onChange={e => setBuscar(e.target.value)} onKeyDown={e => {
                  if (e.key === "Enter" && resultados.length === 1 && !extras.length && !e.nativeEvent.isComposing) {
                    cerrar(); ir(resultados[0]);
                  }
                }} />
            </label>
          )}
          {filtro ? (
            resultados.length || extras.length ? <>
              <div className="cb-nav-options">{resultados.map(destino)}</div>
              {!!extras.length && <div className="cb-nav-tools">{extras.map(herramienta)}</div>}
            </> : <p role="status" className="py-5 text-sm text-center">{vacio}</p>
          ) : personalizado && panel === "mas" ? (
            <>
              {portada && !fijos.includes(portada) && destino(portada)}
              {secundarios.map((g) => (
                <section key={g.id}>
                  {g.id !== "mas" && <h3>{txt[g.id]}</h3>}
                  <div className="cb-nav-options">{g.tabs.map(destino)}</div>
                </section>
              ))}
            </>
          ) : <div className="cb-nav-options">{grupoPanel.tabs.map(destino)}</div>}
          {panel === "mas" && !filtro && <>
            {modelo.opciones.length > 1 && <button className="cb-menu-edit" onClick={() => { cerrar(); onAccesos(); }}>
              <Icono n="mas" s={18} />{txt.titulo}<Flecha />
            </button>}
            {utilidades}
          </>}
        </PanelMovil>
      )}
    </>
  );
}
