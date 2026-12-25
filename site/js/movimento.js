/* O movimento padrão do painel: o que sai some devagar, o que fica desliza até o lugar novo
   e o que entra aparece devagar. A página muda na hora; o movimento é só visual e nada espera por ele. */
"use strict";
(() => {
  const SOME = 620, DESLIZA = 560, CURVA = "cubic-bezier(.3, .1, .2, 1)";
  const chave = (n) => { const d = n.dataset; return d.id || d.ficha || d.no || d.k; };
  const naTela = (r) => r.height > 0 && r.bottom > 0 && r.top < innerHeight;
  /* no celular o cabeçalho das tabelas existe só para o leitor de tela */
  const soParaLeitor = (n) => n.parentElement.localName === "thead" && getComputedStyle(n.parentElement).position === "absolute";
  let parado = 0;

  /* apaga devagar um elemento que já não faz parte da página e depois o tira de lá */
  KX.some = (n, espera = 0, de = 1) => {
    n.classList.add("sumindo");
    n.inert = true;
    if (KX.calmo()) { n.remove(); return; }
    n.animate([{ opacity: de }, { opacity: 0 }], { duration: SOME, delay: espera, easing: "ease-in-out", fill: "both" }).onfinish = () => n.remove();
  };
  KX.aparece = (n, espera = 0) => { if (!KX.calmo() && !parado) n.animate([{ opacity: 0 }, {}], { duration: SOME, delay: espera, easing: "ease-out", fill: "backwards" }); };
  /* ao trocar de aba a tela inteira já aparece devagar: as listas dela não se mexem */
  KX.semMovimento = (faz) => { parado++; try { faz(); } finally { parado--; } };

  /* cópia do que saiu, no mesmo lugar e com o mesmo jeito, só para sumir devagar.
     Ela perde os data-* e ids, para ninguém a confundir com o item de verdade: o CSS dos itens usa classes. */
  function eco({ n, r, pais, colunas, op }, camada, espera) {
    const c = n.cloneNode(true), base = camada.getBoundingClientRect(), fora = document.createElement("div");
    for (const x of [c, ...c.querySelectorAll("*")]) {
      x.removeAttribute("id");
      for (const k of Object.keys(x.dataset)) delete x.dataset[k];
    }
    c.style.cssText += `;width:${r.width}px;height:${r.height}px;margin:0`;
    if (colunas) [...c.children].forEach((x, i) => { x.style.width = `${colunas[i]}px`; });
    let dentro = c;
    for (const p of pais) {
      const x = p.cloneNode(false);
      x.removeAttribute("id");
      x.hidden = false;
      x.style.cssText = colunas ? `width:${r.width}px;margin:0;table-layout:fixed` : "display:contents";
      x.append(dentro);
      dentro = x;
    }
    fora.className = "eco";
    fora.setAttribute("aria-hidden", "true");
    fora.style.cssText = `left:${r.left - base.left - camada.clientLeft + camada.scrollLeft}px;top:${r.top - base.top - camada.clientTop + camada.scrollTop}px;width:${r.width}px;height:${r.height}px`;
    fora.append(dentro);
    camada.append(fora); // no fim: quem procura um item na tela acha primeiro o de verdade
    KX.some(fora, espera, op);
  }

  /* raiz: o que será redesenhado por "muda"; sel: os itens acompanhados, cada um com a sua chave.
     viaja: a chave de um item que vai de um lugar a outro por cima dos demais. */
  KX.comMovimento = (raiz, sel, muda, viaja) => {
    if (parado || KX.calmo() || !raiz.getClientRects().length) { muda(); return; }
    const widget = raiz.closest(".painel") || raiz, camada = raiz.closest(".quadro, .editor, .fotos-area, .tela");
    const itens = () => [...raiz.querySelectorAll(sel)].filter((n) => chave(n) && n.getClientRects().length && !soParaLeitor(n));
    const b0 = raiz.getBoundingClientRect(), a0 = widget.getBoundingClientRect();
    const antes = new Map(itens().map((n) => {
      const r = n.getBoundingClientRect(), v = naTela(r), pais = [], cs = v && getComputedStyle(n);
      for (let p = n.parentElement; v && p && p !== raiz; p = p.parentElement) pais.push(p);
      return [chave(n), { n, r, v, pais, op: v ? +cs.opacity : 1, colunas: v && cs.display === "table-row" ? [...n.children].map((x) => x.getBoundingClientRect().width) : null }];
    }));
    muda();
    const b1 = raiz.getBoundingClientRect(), a1 = widget.getBoundingClientRect(), ficou = new Set(), move = [], entra = [];
    for (const n of itens()) {
      const k = chave(n), a = antes.get(k), r = n.getBoundingClientRect(), v = naTela(r);
      if (a?.v && v) {
        ficou.add(k);
        const x = (a.r.left - b0.left) - (r.left - b1.left), y = (a.r.top - b0.top) - (r.top - b1.top);
        if (Math.abs(x) > .5 || Math.abs(y) > .5 || a.op < .99) move.push({ n, x, y, op: a.op, k });
      } else if (v) entra.push(n);
    }
    const sai = [...antes].filter(([k, a]) => a.v && !ficou.has(k)).map(([, a]) => a), passo = Math.min(70, 360 / (sai.length || 1));
    sai.forEach((a, i) => eco(a, camada, i * passo));
    /* quem fica só fecha o espaço quando o que saiu já está quase apagado */
    const espera = sai.length ? 300 + (sai.length - 1) * passo : 0;
    for (const { n, x, y, op, k } of move) {
      const vai = k === viaja, tempo = vai ? 760 : DESLIZA;
      const anda = n.animate([{ translate: `${x}px ${y}px`, opacity: op }, { translate: "0px 0px" }], { duration: tempo, delay: vai ? 0 : espera, easing: CURVA, fill: "backwards" });
      if (!vai) continue;
      n.classList.add("viaja");
      n.animate([{ scale: 1 }, { scale: 1.05, offset: .3 }, { scale: 1 }], { duration: tempo, easing: "ease-in-out" });
      anda.onfinish = () => n.classList.remove("viaja");
    }
    entra.forEach((n, i) => n.animate([{ opacity: 0 }, {}], { duration: SOME, delay: espera + (move.length ? 160 : 0) + Math.min(i * 40, 240), easing: "ease-out", fill: "backwards" }));
    /* o widget também cresce ou encolhe devagar, e leva junto os que estão embaixo dele */
    const dif = a1.height - a0.height;
    if (Math.abs(dif) > 1 && Math.min(a0.bottom, a1.bottom) < innerHeight) {
      const medida = dif < 0 ? "minHeight" : "maxHeight";
      widget.animate([{ [medida]: `${a0.height}px` }, { [medida]: `${a1.height}px` }], { duration: DESLIZA, delay: espera, easing: CURVA, fill: "backwards" });
    }
  };
})();
