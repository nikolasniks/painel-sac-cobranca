/* Troca de telas pelo endereço (#inicio, #clientes, #avisos, #sac). */
"use strict";
(() => {
  const { $ } = KX;
  const telas = { inicio: KX.telaInicio, clientes: KX.telaClientes, avisos: KX.telaAvisos, sac: KX.telaSac };
  const prontas = new Set();
  let atual = null;

  function marcaAba() {
    const aba = $(`[data-aba="${atual}"]`), m = $(".abas-marca");
    m.style.width = `${aba.offsetWidth}px`;
    m.style.height = `${aba.offsetHeight}px`;
    m.style.transform = `translate(${aba.offsetLeft}px, ${aba.offsetTop}px)`;
  }

  KX.atualizaTela = () => telas[atual].atualiza($(`#tela-${atual}`));

  function abre() {
    const pedido = location.hash.slice(1), primeira = atual === null;
    if (pedido === "conteudo" && !primeira) return;
    const id = Object.hasOwn(telas, pedido) ? pedido : "inicio";
    const el = $(`#tela-${id}`);
    if (!prontas.has(id)) { telas[id].monta(el); prontas.add(id); }
    atual = id;
    for (const k of Object.keys(telas)) {
      $(`#tela-${k}`).hidden = k !== id;
      const aba = $(`[data-aba="${k}"]`);
      if (k === id) aba.setAttribute("aria-current", "page"); else aba.removeAttribute("aria-current");
    }
    document.body.dataset.tela = id;
    document.title = `${telas[id].titulo} | Painel Koex`;
    KX.atualizaTela();
    marcaAba();
    el.classList.remove("entrando");
    void el.offsetWidth; // reinicia a animação de entrada
    el.classList.add("entrando");
    if (!primeira) { scrollTo(0, 0); $("#conteudo").focus({ preventScroll: true }); }
  }

  document.addEventListener("click", (e) => {
    const f = e.target.closest("[data-ficha]");
    if (f) KX.abreFicha(+f.dataset.ficha);
    if (e.target.closest(".pular")) { e.preventDefault(); $("#conteudo").focus(); }
  });
  document.addEventListener("animationend", (e) => {
    if (e.animationName === "entra-tela") e.target.classList.remove("entrando");
  });
  KX.ligaFicha();
  KX.ligaNovoChamado();
  addEventListener("hashchange", abre);
  new ResizeObserver(marcaAba).observe($(".abas"));
  document.fonts?.ready.then(marcaAba);
  abre();
  requestAnimationFrame(() => document.body.classList.add("pronto"));
})();
