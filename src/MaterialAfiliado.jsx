import { useState, useEffect, useRef } from "react";
import { categorias, indiceSemana, amazonES, productos } from "./materialAfiliado.js";

const textos = {
  fr: {
    titulo: "Matériel de football", tipos: ["Personnalisable", "Entraînement", "Gardien"],
    adulto: "J’ai au moins 18 ans et je souhaite voir des recommandations commerciales de football sur cet appareil.",
    nota: "Seule la catégorie choisie est utilisée. Les noms et les numéros se personnalisent sur Amazon.",
    anuncio: "Publicité · Lien affilié", aviso: "En tant que Partenaire Amazon, EBLDigital réalise un bénéfice sur les achats remplissant les conditions requises.",
    push: "J’accepte les notifications publicitaires de matériel de football d’EBLDigital sur cet appareil, une par semaine au maximum.",
    baja: "Désactiver les notifications commerciales", ayuda: "Activez les notifications dans Mon compte, puis acceptez séparément les notifications commerciales.",
    error: "Modification non confirmée. Vérifiez votre connexion et réessayez.",
    ocultar: "Masquer", quitar: "Désactiver les recommandations", siguiente: "Autre idée", anterior: "Précédent",
    ver: "Voir sur Amazon.es", ajustes: "Préférences", privacidad: "Confidentialité", cargar: "Vérification…", reintentar: "Réessayer",
  },
  de: {
    titulo: "Fußballausrüstung", tipos: ["Personalisierbar", "Training", "Torwart"],
    adulto: "Ich bin mindestens 18 Jahre alt und möchte auf diesem Gerät Werbung für Fußballartikel sehen.",
    nota: "Nur die gewählte Kategorie wird verwendet. Namen und Nummern gibst du bei Amazon ein.",
    anuncio: "Werbung · Affiliate-Link", aviso: "Als Amazon-Partner verdient EBLDigital an qualifizierten Verkäufen.",
    push: "Ich möchte auf diesem Gerät höchstens einmal pro Woche Werbung für Fußballartikel von EBLDigital per Push erhalten.",
    baja: "Werbemitteilungen deaktivieren", ayuda: "Aktiviere zuerst Mitteilungen in Mein Konto und stimme Werbung danach separat zu.",
    error: "Änderung nicht bestätigt. Bitte prüfe deine Verbindung und versuche es erneut.",
    ocultar: "Ausblenden", quitar: "Empfehlungen deaktivieren", siguiente: "Weitere Idee", anterior: "Zurück",
    ver: "Auf Amazon.es ansehen", ajustes: "Einstellungen", privacidad: "Datenschutz", cargar: "Wird geprüft…", reintentar: "Erneut versuchen",
  },
  pt: {
    titulo: "Material de futebol", tipos: ["Personalizáveis", "Treino", "Guarda-redes"],
    adulto: "Tenho pelo menos 18 anos e quero ver recomendações comerciais de futebol neste dispositivo.",
    nota: "Só usamos a categoria escolhida. Personalize nomes e números na Amazon.",
    anuncio: "Publicidade · Link de afiliado", aviso: "Como afiliada da Amazon, a EBLDigital recebe comissões por compras elegíveis.",
    push: "Aceito receber publicidade de material de futebol da EBLDigital neste dispositivo. No máximo um aviso por semana.",
    baja: "Desativar avisos comerciais", ayuda: "Ative os avisos do dispositivo em A minha conta e depois aceite os comerciais em separado.",
    error: "Alteração não confirmada. Verifique a ligação e tente novamente.",
    ocultar: "Ocultar", quitar: "Desativar recomendações", siguiente: "Outra ideia", anterior: "Anterior",
    ver: "Ver na Amazon.es", ajustes: "Preferências", privacidad: "Privacidade", cargar: "A verificar…", reintentar: "Tentar de novo",
  },
  es: {
    titulo: "Material a tu medida", tipos: ["Personalizables", "Entreno", "Portería"],
    adulto: "Soy mayor de 18 años y quiero ver recomendaciones comerciales de fútbol en este dispositivo.",
    nota: "Solo usamos la categoría que eliges. Los nombres y dorsales se personalizan en Amazon.",
    anuncio: "Publicidad · Enlace de afiliado", aviso: "En calidad de Afiliado de Amazon, EBLDigital obtiene ingresos por las compras adscritas que cumplen los requisitos aplicables.",
    push: "Acepto recibir publicidad de material de fútbol de EBLDigital en este dispositivo. Máximo un aviso semanal.",
    baja: "Desactivar avisos comerciales", ayuda: "Para recibir publicidad por push, activa primero los avisos del dispositivo en Mi cuenta. Después podrás aceptar los comerciales por separado.",
    error: "No se pudo confirmar el cambio de avisos. Revisa la conexión y vuelve a intentarlo.",
    ocultar: "Ocultar", quitar: "Dejar de ver recomendaciones", siguiente: "Otra idea", anterior: "Anterior",
    ver: "Ver en Amazon.es", ajustes: "Preferencias", privacidad: "Privacidad", cargar: "Comprobando avisos…", reintentar: "Reintentar",
  },
  en: {
    titulo: "Football gear for you", tipos: ["Custom gear", "Training", "Goalkeeping"],
    adulto: "I am 18 or older and want to see commercial football recommendations on this device.",
    nota: "We only use the category you select. Customise names and numbers on Amazon.",
    anuncio: "Ad · Affiliate link", aviso: "As an Amazon Associate, EBLDigital earns from qualifying purchases.",
    push: "I agree to receive football gear ads from EBLDigital on this device. At most one notification per week.",
    baja: "Turn off promotional notifications", ayuda: "First enable device notifications under My account. Then opt in to promotional notifications separately.",
    error: "Could not confirm notification changes. Check your connection and try again.",
    ocultar: "Hide", quitar: "Stop recommendations", siguiente: "Another idea", anterior: "Previous",
    ver: "See on Amazon.es", ajustes: "Preferences", privacidad: "Privacy", cargar: "Checking notifications…", reintentar: "Retry",
  },
};

export const personalizados = productos.map(([q, es, en, info, tip], i) => ({
  id: 29 + i, q, icon: ["👕","🛡️","🎒","💧"][i], cat: "personal", name: { es, en }, desc: { es: info, en: tip },
}));

function leer(clave) {
  try {
    const valor = localStorage.getItem(clave);
    return [...categorias, "off"].includes(valor) ? valor : "";
  } catch { return ""; }
}

export function useMaterial({ usuario, permitido, pushListo, peticion, lang }) {
  const clave = "cb_material_v1:" + usuario;
  const [estado, setEstado] = useState({});
  const [intento, reintentar] = useState(0);
  const generacion = useRef(0);
  const id = generacion.current;
  const actual = estado.clave === clave ? estado : {};
  const categoria = actual.categoria || "";
  const visible = permitido && categorias.includes(categoria);
  const push = !!actual.push;
  const ocupado = actual.ocupado;
  const cambiar = datos => setEstado(prev => prev.clave === clave ? { ...prev, ...datos } : prev);
  useEffect(() => {
    const turno = ++generacion.current;
    const local = usuario ? leer(clave) : "";
    const consultar = !!usuario && pushListo && (permitido || categorias.includes(local));
    setEstado({ clave, categoria: local, ocupado: consultar });
    if (consultar) peticion("estado").then(cat => {
      if (turno === generacion.current) setEstado({ clave, categoria: cat || local, push: !!cat });
    }).catch(() => {
      if (turno === generacion.current) cambiar({ ocupado: false, error: true, desconocido: true });
    });
    return () => { generacion.current++; };
  }, [clave, permitido, pushListo, intento]); // eslint-disable-line

  async function aplicar(cat, avisar) {
    if (ocupado || (avisar && (!permitido || !pushListo || !categorias.includes(cat)))) return;
    cambiar({ ocupado: true, error: false });
    if (avisar || push || (actual.desconocido && categorias.includes(categoria))) {
      try { await peticion(avisar ? "alta" : "baja", cat, lang); }
      catch { cambiar({ ocupado: false, error: true }); return; }
    }
    if (id !== generacion.current) return;
    try { localStorage.setItem(clave, cat); } catch { /* Solo durante esta sesión. */ }
    setEstado({ clave, categoria: cat, push: avisar });
  }
  return { ...actual, visible, categoria, push, pushListo, permitido, aplicar, reintentar: () => reintentar(x => x + 1), lang };
}

export function PreferenciasMaterial({ modelo, C, compacto = false }) {
  const { visible, permitido, categoria, pushListo, push, ocupado, aplicar, error, desconocido, lang } = modelo;
  const t = textos[lang] || textos.en;
  if (!permitido && !push) return null;
  return (
    <section className="text-sm space-y-2" style={{ color: C.chalk }}>
      {!compacto && <h3 className="font-display font-bold text-base">{t.titulo}</h3>}
      {permitido && !visible && <label className="flex items-start gap-3 min-h-11 cursor-pointer py-1">
        <input type="checkbox" className="size-5 shrink-0" checked={false} disabled={ocupado}
          onChange={() => aplicar("personal", false)} />{t.adulto}
      </label>}
      {visible && <div className="flex flex-wrap gap-1">
        {categorias.map((k,i) => <button key={k} type="button" aria-pressed={categoria === k} disabled={ocupado}
          className="min-h-11 rounded-xl border px-3 text-xs font-semibold"
          style={{ background: categoria === k ? "#cdf581" : C.panel2, color: categoria === k ? "#0e322a" : C.chalk, borderColor: C.line }}
          onClick={() => aplicar(k, push)}>{t.tipos[i]}</button>)}
      </div>}
      {permitido && <p className="text-xs leading-relaxed" style={{ color: C.dim }}>{t.nota} <a className="underline" target="_blank" rel="noopener" href="/privacidad/">{t.privacidad}</a></p>}
      {ocupado && <p role="status">{t.cargar}</p>}
      {error && <p role="alert">{t.error} {desconocido && <button className="underline min-h-11" onClick={modelo.reintentar}>{t.reintentar}</button>}</p>}
      {visible && !pushListo && <p className="text-xs" style={{ color: C.dim }}>{t.ayuda}</p>}
      {visible && pushListo && !push && !desconocido && <label className="flex gap-3 items-start min-h-11 py-2 cursor-pointer">
        <input className="size-5 shrink-0" type="checkbox" checked={false} disabled={ocupado} onChange={() => aplicar(categoria, true)} />{t.push}
      </label>}
      {(push || (visible && desconocido)) && <button type="button" disabled={ocupado} className="min-h-11 underline text-sm" onClick={() => aplicar(categoria, false)}>{t.baja}</button>}
      {visible && <button type="button" disabled={ocupado} className="block min-h-11 underline text-xs" onClick={() => aplicar("off", false)}>{t.quitar}</button>}
    </section>
  );
}

export function SeleccionMaterial({ modelo, C, tienda, fecha }) {
  const { categoria, permitido, visible, lang, aplicar } = modelo;
  const [paso, setPaso] = useState(0);
  const [configurar, setConfigurar] = useState(false);
  const t = textos[lang] || textos.en;
  const ref = useRef(null);
  useEffect(() => {
    const url = new URL(location.href);
    if (!ref.current || url.searchParams.get("material") !== "seleccion" || modelo.ocupado) return;
    url.searchParams.delete("material");
    history.replaceState(history.state, "", url);
    ref.current.focus({ preventScroll: true });
    ref.current.scrollIntoView({ block: "center" });
  }, [visible, modelo.ocupado, permitido]);
  if (!permitido || !modelo.clave || categoria === "off") return null;
  const lista = tienda.filter(p => p.cat === ({ personal: "personal", entreno: "training", porteria: "gk" })[categoria]);
  const indice = lista.length ? ((indiceSemana(fecha) + paso) % lista.length + lista.length) % lista.length : 0;
  const p = lista[indice];
  return <aside tabIndex={-1} ref={ref} aria-label={t.titulo} className="my-4 rounded-2xl overflow-hidden border" style={{ borderColor: C.line, background: C.panel }}>
    {!visible ? <div className="p-4">
      <PreferenciasMaterial modelo={{ ...modelo, aplicar: (...args) => { setConfigurar(true); aplicar(...args); } }} C={C} />
      <button type="button" disabled={modelo.ocupado} className="min-h-11 underline text-xs" onClick={() => aplicar("off", false)}>{t.ocultar}</button>
    </div> : <>
      <div className="p-4 sm:p-5 text-white bg-[#0c332d]">
        <div className="text-xs text-[#cdf581] font-semibold">{t.anuncio} · {t.tipos[categorias.indexOf(categoria)]}</div>
        <div className="flex flex-wrap items-center gap-4 my-4">
          <div className="text-4xl rounded-2xl bg-white/10 p-3" aria-hidden="true">{p.icon}</div>
          <div className="flex-1 min-w-[145px]" aria-live="polite">
            <h3 className="font-semibold text-lg leading-tight">{p.name[lang] || p.name.en}</h3>
            <p className="text-sm mt-1 text-[#d3e6df]">{p.desc[lang] || p.desc.en}</p>
          </div>
          <a target="_blank" rel="noopener sponsored nofollow" referrerPolicy="origin" href={amazonES(p.q)}
            className="flex items-center justify-center min-h-12 w-full sm:w-auto px-4 rounded-xl font-semibold text-sm text-[#0c332d] bg-[#cdf581]">{t.ver} ↗</a>
        </div>
        <p className="text-xs text-[#d3e6df]">{t.aviso}</p>
      </div>
      <div className="px-4 pb-2" style={{ color:C.chalk }}>
        <div className="flex items-center gap-3 text-sm">
          <button type="button" aria-label={t.anterior} className="size-11" onClick={() => setPaso(paso-1)}>←</button>
          <span className="text-xs tabular-nums">{indice+1} / {lista.length}</span>
          <button type="button" className="min-h-11 ml-auto" onClick={() => setPaso(paso+1)}>{t.siguiente} →</button>
        </div>
        <details open={configurar} onToggle={e => setConfigurar(e.currentTarget.open)}><summary className="cursor-pointer text-sm py-3">{t.ajustes}</summary>
          <PreferenciasMaterial modelo={modelo} C={C} compacto />
        </details>
      </div>
    </>}
  </aside>;
}
