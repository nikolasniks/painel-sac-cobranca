/* Troca de telas pelo endereço (#inicio, #clientes, #avisos, #sac, #configuracoes). */
"use strict";
(() => {
  const { $ } = KX;
  const telas = { inicio: KX.telaInicio, clientes: KX.telaClientes, avisos: KX.telaAvisos, sac: KX.telaSac, configuracoes: KX.telaAjustes };
  const prontas = new Set();
  let atual = null, aba = null, trocando = false, fimEntrada;

  function marcaAba() {
    const a = $(`[data-aba="${aba}"]`), m = $(".abas-marca");
    m.style.width = `${a.offsetWidth}px`;
    m.style.height = `${a.offsetHeight}px`;
    m.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
  }

  KX.atualizaTela = () => { telas[atual].atualiza($(`#tela-${atual}`)); KX.contaAbas(); };

  /* o menu mostra em qualquer tela o total e quanto falta em cada parte */
  KX.contaAbas = () => {
    const abertos = KX.emAberto(), sac = KX.chamados.filter((x) => x.etapa !== "resolvido");
    const hoje = abertos.filter((c) => !KX.parado(c)).flatMap((c) => KX.envios(c).filter((e) => e.dias === -c.venc).map((e) => c.enviados[e.chave]));
    const pct = Math.round(KX.soma(KX.clientes.filter((c) => c.pago)) / KX.soma(KX.clientes) * 100);
    const n = sac.length, feitos = hoje.filter(Boolean).length;
    const vencidos = abertos.filter((c) => c.venc < 0).length, atrasados = sac.filter((x) => x.prazo < 0).length;
    const mede = (id, parte, todo, texto) => {
      const aba = $(`[data-aba="${id}"]`);
      $("small", aba).textContent = texto;
      $(".fio b", aba).style.transform = `translateX(${(todo ? parte / todo : 0) * 100 - 100}%)`;
    };
    mede("inicio", pct, 100, `${pct}% recebido`);
    mede("clientes", vencidos, KX.clientes.length, `${vencidos} de ${KX.clientes.length} vencidos`);
    mede("avisos", feitos, hoje.length, KX.semEnvioHoje() ? "Sem envio hoje" : `${feitos} de ${hoje.length} enviados`);
    mede("sac", atrasados, n, `${atrasados} de ${n} em atraso`);
    $("#conta-sac").innerHTML = n ? `${n}<span class="visually-hidden"> em aberto</span>` : "";

    const deve = KX.soma(abertos), sem = abertos.reduce((t, c) => t + c.valor, 0);
    document.querySelectorAll(".g-total").forEach((el) => {
      el.innerHTML = `<span>Total em aberto</span><strong>${KX.reais(deve)}</strong><small>${KX.reais(deve - sem)} de multa e juros</small>`;
    });
    marcaAba();
  };

  const pedida = () => { const p = location.hash.slice(1); return Object.hasOwn(telas, p) ? p : p === "conteudo" && atual ? null : "inicio"; };

  function marca(id) {
    aba = id;
    for (const k of Object.keys(telas)) {
      const a = $(`[data-aba="${k}"]`);
      if (k === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    marcaAba();
  }

  /* capsula: a do título continua na tela e só o conteúdo dela muda */
  function mostra(id, capsula) {
    const primeira = atual === null, el = $(`#tela-${id}`), nota = $(".exemplo");
    const antes = capsula && [$(".abertura", $(`#tela-${atual}`)), nota].map((n) => n.getBoundingClientRect());
    if (!prontas.has(id)) { telas[id].monta(el); prontas.add(id); }
    atual = id;
    marca(id);
    for (const k of Object.keys(telas)) $(`#tela-${k}`).hidden = k !== id;
    document.body.dataset.tela = id;
    document.title = `${telas[id].titulo} | Painel Koex`;
    KX.semMovimento(KX.atualizaTela);
    el.classList.remove("entrando");
    void el.offsetWidth; // reinicia a animação de entrada
    el.classList.toggle("mesma-capsula", !!capsula);
    el.classList.add("entrando");
    clearTimeout(fimEntrada);
    fimEntrada = setTimeout(() => el.classList.remove("entrando"), 900);
    if (primeira) return;
    scrollTo(0, 0);
    $("#conteudo").focus({ preventScroll: true });
    if (!capsula) return;
    /* a altura da cápsula muda de aba para aba, e a barra de rolagem tira um pouco da largura: tudo desliza, nada pula */
    const jeito = { duration: 480, easing: "cubic-bezier(.3, .1, .2, 1)" }, nova = $(".abertura", el), r = nova.getBoundingClientRect(), n = nota.getBoundingClientRect();
    if (Math.abs(r.width - antes[0].width) > .5 || Math.abs(r.height - antes[0].height) > .5) {
      const cabe = (q) => ({ width: `${q.width}px`, height: `${q.height}px`, overflow: "clip" }); // o que ainda não cabe não vaza para o widget de baixo
      nova.animate([cabe(antes[0]), cabe(r)], jeito);
    }
    if (Math.abs(n.left - antes[1].left) > .5) nota.animate([{ translate: `${antes[1].left - n.left}px 0px` }, { translate: "0px 0px" }], jeito);
  }

  /* a aba antiga some devagar e só então a nova aparece: os textos das duas nunca se misturam */
  async function troca() {
    const id = pedida();
    if (!id) return;
    KX.semDesfazer();
    if (KX.calmo()) { mostra(id); return; }
    marca(id);
    if (trocando) return; // cliques seguidos: ao terminar de sumir, abre a última aba pedida
    trocando = true;
    const tela = $(`#tela-${atual}`), capsula = scrollY < 4, dela = $(".abertura", tela);
    const partes = capsula ? [...tela.children].filter((n) => n !== dela).concat([...dela.children]) : [tela];
    tela.inert = true;
    const some = partes.map((n) => n.animate([{ opacity: getComputedStyle(n).opacity }, { opacity: 0 }], { duration: 280, easing: "ease-in-out", fill: "forwards" }));
    await Promise.allSettled(some.map((x) => x.finished));
    trocando = false;
    mostra(pedida() || atual, capsula);
    tela.inert = false;
    for (const x of some) x.cancel();
  }

  addEventListener("pointerdown", () => { document.documentElement.dataset.mouse = ""; }, true);
  addEventListener("keydown", (e) => { if (/^(Tab|Arrow|Home|End|Page)/.test(e.key)) delete document.documentElement.dataset.mouse; }, true);

  function comeca() {
    document.addEventListener("click", (e) => {
      const f = e.target.closest("[data-ficha]");
      if (f && !e.target.closest("[data-enviar]")) KX.abreFicha(+f.dataset.ficha);
      const ch = e.target.closest("[data-chamado]");
      if (ch && !e.target.closest("[data-mover]")) KX.abreChamado(ch.dataset.chamado);
      if (e.target.closest(".pular")) { e.preventDefault(); $("#conteudo").focus(); }
    });
    KX.ligaFicha();
    KX.ligaFotos();
    KX.ligaNovoChamado();
    KX.ligaChamado();
    KX.ligaNovoCliente();
    addEventListener("hashchange", troca);
    new ResizeObserver(marcaAba).observe($(".abas"));
    document.fonts?.ready.then(marcaAba);
    mostra(pedida());
    requestAnimationFrame(() => document.body.classList.add("pronto"));
  }
  KX.entrada(comeca);
})();
