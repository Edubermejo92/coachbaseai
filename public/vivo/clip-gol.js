/* El entrenador y el enlace público reproducen la misma celebración. El
   componente solo recibe los datos visibles, nunca la plantilla. */
customElements.define("cb-clip-gol", class extends HTMLElement {
  static get observedAttributes() { return ["data-clip"]; }
  constructor() {
    super();
    this.attachShadow({mode:"open"});
  }
  attributeChangedCallback() {
    const { gol, local, visitante, a, b, escudo, lang } = JSON.parse(this.dataset.clip);
    const etiquetas = {
      es: ["¡GOL!", "Gol", "Asistencia"], en: ["GOAL!", "Goal", "Assist"],
      fr: ["BUT !", "But", "Passe décisive"], de: ["TOR!", "Tor", "Vorlage"],
      pt: ["GOLO!", "Golo", "Assistência"],
    };
    const [grito, marca, pase] = etiquetas[lang] || etiquetas.es;
    const raiz = this.shadowRoot;
    raiz.innerHTML = `<style>
      :host {display:block;width:100%;container-type:inline-size;color:white;font:700 16px/1.2 system-ui,sans-serif}
      * {box-sizing:border-box}
      article {position:relative;isolation:isolate;overflow:hidden;border-radius:18px;padding:4cqw;
        background:radial-gradient(ellipse at 70% 0%,#1e644e,transparent 65%),#0a1c30;
        border:1px solid #ffffff36;box-shadow:0 12px 40px #06141c3a}
      article::before {content:"";position:absolute;inset:0;z-index:-1;
        background:repeating-linear-gradient(120deg,transparent 0 7cqw,#ffffff08 7cqw 14cqw)}
      header,footer,.jugada {display:flex;align-items:center;gap:3cqw}
      header {margin-bottom:3cqw;color:#c3fd83;font-size:9cqw;line-height:1;font-weight:950;letter-spacing:-.04em;font-style:italic;animation:entrada .45s both}
      header img {object-fit:contain;width:10cqw;height:10cqw;border-radius:50%;background:white;padding:1cqw}
      time {margin-left:auto;color:white;font-size:6cqw;font-variant-numeric:tabular-nums}
      .jugada {align-items:stretch;justify-content:center}
      section {position:relative;flex:1;min-width:0;max-width:68cqw;isolation:isolate;overflow:hidden;border-radius:12px;
        background:linear-gradient(150deg,#355275,#0d253e);animation:entrada .5s .1s both}
      section+section {animation-delay:.45s}
      .retrato {display:grid;place-items:center;height:45cqw;position:relative;overflow:hidden}
      .retrato img {position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 24%;animation:zoom 6s ease-out both}
      .inicial {font-size:21cqw;color:#d6edff;font-weight:900}
      .numero {position:absolute;top:2cqw;left:2cqw;font-size:4cqw;background:#06141ddd;padding:1cqw 2cqw;border-radius:7px}
      .pie {background:#061523;padding:2.5cqw;text-align:center;overflow-wrap:anywhere;line-height:1.15}
      small {display:block;font-size:3.4cqw;color:#bafa7f;font-weight:700}
      section+section small {color:#8edbff}
      strong {display:block;font-size:5cqw;margin-top:1cqw;animation:entrada .5s .65s both}
      footer {margin-top:3cqw;font-size:3.5cqw;animation:entrada .5s .3s both}
      footer span {flex:1;overflow-wrap:anywhere;text-align:left}
      footer span:first-child {text-align:right}
      b {font-weight:900;color:#c3fd83;font-size:6cqw;white-space:nowrap}
      @keyframes zoom {from {transform:scale(1.09)} to {transform:none}}
      @keyframes entrada {from {opacity:0;transform:translateY(12px)} to {opacity:1;transform:none}}
      @media(prefers-reduced-motion:reduce){* {animation:none!important}}
    </style><article><header></header><div class="jugada"></div><footer></footer></article>`;
    function nodo(padre, tipo, texto, clase) {
      const n = document.createElement(tipo);
      if (clase) n.className = clase;
      if (texto != null) n.textContent = texto;
      padre.appendChild(n);
      return n;
    }
    function imagen(padre, url) {
      if (!url || !/^(https:\/\/|\/(?!\/))/.test(url)) return;
      const img = nodo(padre,"img");
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.onerror = () => img.remove();
      img.src = url;
    }
    const cab = raiz.querySelector("header"), pie = raiz.querySelector("footer");
    imagen(cab,escudo);
    nodo(cab,"span",grito);
    if (gol.min) nodo(cab,"time",gol.min+"′");
    function jugador(rol, nombre, foto, dorsal) {
      const panel = nodo(raiz.querySelector(".jugada"),"section");
      const retrato = nodo(panel,"div",null,"retrato");
      nodo(retrato,"span",nombre?.[0] || "⚽","inicial");
      imagen(retrato,foto);
      if (dorsal) nodo(retrato,"span","#"+dorsal,"numero");
      const texto = nodo(panel,"div",null,"pie");
      nodo(texto,"small",rol);
      nodo(texto,"strong",nombre || "—");
    }
    jugador("⚽ "+marca,gol.nombre,gol.foto,gol.dorsal);
    if (gol.asist) jugador("👟 "+pase,gol.asist,gol.fotoAsist,gol.dorsalAsist);
    nodo(pie,"span",local);
    nodo(pie,"b",a+" – "+b);
    nodo(pie,"span",visitante);
  }
});
