import { useLayoutEffect, useRef } from "react";

const etiquetas = {
  es: "Desplazar la pizarra verticalmente",
  en: "Scroll the board vertically",
  fr: "Faire défiler le tableau verticalement",
  de: "Taktiktafel vertikal verschieben",
  pt: "Deslocar o quadro na vertical",
};

// En la página la barra permanece bajo el dedo aunque se mueva el campo.
// En pantalla completa el desplazamiento se aplica al encuadre del SVG.
export default function BarraPizarra({ lang, full, posicion, desplazar }) {
  const ref = useRef(null);
  const limites = useRef({});

  useLayoutEffect(() => {
    if (full) return;
    const barra = ref.current;
    const campo = barra.parentElement;
    const panel = campo.closest(".wb-pizarra");
    const mandos = panel.querySelector(".wb-editar");
    if (!mandos) { barra.hidden = true; return; }
    const pie = document.querySelector(".cb-dock");
    const medir = () => {
      const rect = campo.getBoundingClientRect();
      const techo = parseFloat(getComputedStyle(mandos).top) + mandos.offsetHeight + 8;
      const suelo = window.innerHeight - (pie?.offsetHeight || 0) - 8;
      // Calculamos la posición desde el origen del documento, para que el
      // tirador no se escape del dedo al desplazar la página.
      const origen = rect.top + window.scrollY;
      const disponible = suelo - techo;
      const alto = Math.min(196, disponible, rect.height,
        Math.max(116, Math.min(disponible * 0.46, suelo - origen - 4)));
      // Si se ha seguido bajando con el dedo sobre el césped, la barra
      // acompaña al borde inferior. Al agarrarla se fija su recorrido.
      const ancla = Math.min(suelo - alto, Math.max(origen + 4, techo + (disponible - alto) * 0.6));
      const arriba = barra.matches(":active") ? limites.current.arriba : Math.min(ancla, rect.bottom - alto);
      const inicio = Math.max(0, origen - arriba);
      const fin = Math.min(document.documentElement.scrollHeight - window.innerHeight,
        origen + rect.height - arriba - alto);
      limites.current = { inicio, fin, arriba };
      barra.hidden = alto < 80 || fin <= inicio || arriba < techo - 1 || rect.top > arriba + 1;
      if (barra.hidden) return;
      barra.style.left = rect.right + "px";
      barra.style.top = arriba + "px";
      barra.style.height = alto + "px";
      barra.value = 100 * (window.scrollY - inicio) / (fin - inicio);
    };
    medir();
    const observer = new ResizeObserver(medir);
    [campo, panel, mandos, pie, document.body].forEach(el => el && observer.observe(el));
    window.addEventListener("scroll", medir, { passive: true });
    window.addEventListener("resize", medir);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", medir);
      window.removeEventListener("resize", medir);
    };
  }, [full]);

  const cambiar = e => {
    const proporcion = e.currentTarget.valueAsNumber / 100;
    if (full) return desplazar(proporcion);
    const { inicio, fin } = limites.current;
    window.scrollTo({ top: inicio + (fin - inicio) * proporcion, behavior: "instant" });
  };
  return <input ref={ref} className="wb-barra" type="range" min="0" max="100" step="0.1"
    aria-label={etiquetas[lang] || etiquetas.es} aria-orientation="vertical"
    {...(full ? { value: Math.max(0, Math.min(100, posicion * 100)) } : {})}
    onChange={cambiar} />;
}
