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
function PanelMovil({ titulo, cerrar, etiquetaCerrar, children }) {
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
          <h2 id="cb-group-title">{titulo}</h2>
          <button onClick={cerrar} aria-label={etiquetaCerrar}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 5l10 10M5 15 15 5" /></svg>
          </button>
        </div>
        <div className="cb-sheet-body">{children}</div>
      </div>
    </dialog>
  );
}

export default function Navegacion({ modelo, tab, ir, t, lang, label, Icono, bloqueada, atajo, avisos,
  onGuia, onCuenta, equipo, pie, categorias }) {
  const txt = textosNavegacion(lang);
  const { portada, grupos, personalizado, fijos, secundarios } = modelo;
  const activo = grupos.find((g) => g.tabs.includes(tab))?.id;
  const [abierto, setAbierto] = useState(activo);
  const [panel, setPanel] = useState(null);
  const disparador = useRef(null);
  const cerrar = () => setPanel(null);
  useEffect(() => {
    if (!panel && disparador.current) {
      disparador.current.focus({ preventScroll: true });
      disparador.current = null;
    }
  }, [panel]);
  const grupoPanel = grupos.find((g) => g.id === panel);
  useEffect(() => {
    setAbierto(activo);
    setPanel(null);
  }, [tab, activo]);
  useEffect(() => {
    const ancha = window.matchMedia("(min-width: 1024px)");
    const alGirar = () => { if (ancha.matches) setPanel(null); };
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
  const utilidades = (
    <div className="cb-nav-tools">
      <button onClick={() => { cerrar(); onCuenta(); }}><Icono n="cuenta" s={20} />{t("p.account")}</button>
      <button onClick={() => { cerrar(); onGuia(); }}><Icono n="guia" s={20} />{t("gu.open")}</button>
      {equipo.web && <a href={equipo.web} target="_blank" rel="noreferrer">{txt.web} ↗</a>}
      {equipo.maps && <a href={equipo.maps} target="_blank" rel="noreferrer">{txt.mapa} ↗</a>}
    </div>
  );
  const aviso = avisos ? <i className="cb-nav-notice" aria-hidden="true" /> : null;
  const fijosMovil = personalizado ? grupos.filter((g) => g.id === "mas") : grupos;
  const seleccionado = personalizado && !fijos.includes(tab) ? "mas" : activo;
  return (
    <>
      <nav className="cb-sidebar" aria-label={t("c.nav")}>
        {portada && destino(portada)}
        {grupos.map((g) => (
          <div className="cb-nav-group" key={g.id}>
            <button data-nav-group={g.id} aria-expanded={abierto === g.id} aria-controls={"cb-sub-" + g.id}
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
        <nav className="cb-bottom" aria-label={t("c.nav")}>
          {fijos.map((k) => (
            <button key={k} data-nav-tab={k} aria-label={label(k)} title={label(k)} onClick={() => ir(k)}
              aria-current={tab === k ? "page" : undefined}>
              <Icono n={k} s={23} />
              <span>{label(k)}</span>
            </button>
          ))}
          {fijosMovil.map((g) => (
            <button key={g.id} data-nav-group={g.id} data-current={seleccionado === g.id}
              aria-expanded={g.id === panel} aria-haspopup="dialog" onClick={(e) => { disparador.current = e.currentTarget; setPanel(g.id); }}>
              <Icono n={g.icono} s={23} />
              <span>{txt[g.id]}</span>
              {g.id === "mas" && aviso}
            </button>
          ))}
        </nav>
      </div>
      {grupoPanel && (
        <PanelMovil titulo={txt[panel]} cerrar={cerrar} etiquetaCerrar={t("c.closeBtn")}>
          {personalizado ? (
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
          {panel === "mas" && utilidades}
        </PanelMovil>
      )}
    </>
  );
}
