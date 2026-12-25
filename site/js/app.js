/* Troca de telas pelo endereço (#inicio, #clientes, #avisos, #sac). */
"use strict";
(() => {
  const { $ } = KX;
  const telas = { inicio: KX.telaInicio, clientes: KX.telaClientes, avisos: KX.telaAvisos, sac: KX.telaSac };
  const prontas = new Set();
  let atual = null, fimEntrada;

  function marcaAba() {
    const aba = $(`[data-aba="${atual}"]`), m = $(".abas-marca");
    m.style.width = `${aba.offsetWidth}px`;
    m.style.height = `${aba.offsetHeight}px`;
    m.style.transform = `translate(${aba.offsetLeft}px, ${aba.offsetTop}px)`;
  }

  KX.atualizaTela = () => { telas[atual].atualiza($(`#tela-${atual}`)); KX.contaAbas(); };

  /* os chamados abertos aparecem no menu, em qualquer tela */
  KX.contaAbas = () => {
    const n = KX.chamados.filter((x) => x.etapa !== "resolvido").length;
    $("#conta-sac").innerHTML = n ? `${n}<span class="visually-hidden"> em aberto</span>` : "";
    marcaAba();
  };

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
    el.classList.remove("entrando");
    void el.offsetWidth; // reinicia a animação de entrada
    el.classList.add("entrando");
    clearTimeout(fimEntrada);
    fimEntrada = setTimeout(() => el.classList.remove("entrando"), 600);
    if (!primeira) { scrollTo(0, 0); $("#conteudo").focus({ preventScroll: true }); }
  }

  document.addEventListener("click", (e) => {
    const f = e.target.closest("[data-ficha]");
    if (f) KX.abreFicha(+f.dataset.ficha);
    if (e.target.closest(".pular")) { e.preventDefault(); $("#conteudo").focus(); }
  });
  KX.ligaFicha();
  KX.ligaNovoChamado();
  addEventListener("hashchange", abre);
  new ResizeObserver(marcaAba).observe($(".abas"));
  document.fonts?.ready.then(marcaAba);
  abre();
  requestAnimationFrame(() => document.body.classList.add("pronto"));
})();
