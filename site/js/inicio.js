"use strict";
(() => {
  const { $, ic, reais, plural, esc, pinta } = KX;
  let diaAberto = 0;

  function numeros() {
    const abertos = KX.emAberto(), pagos = KX.clientes.filter((c) => c.pago);
    const venc = abertos.filter((c) => c.venc < 0), avencer = abertos.filter((c) => c.venc >= 0);
    const bloco = (id, nome, l) => `<a href="#clientes" data-situacao="${id}">
      <span class="rotulo"><i class="ponto cor-${id}"></i>${nome}</span>
      <strong>${reais(KX.soma(l))}</strong><small>${plural(l.length, "cliente", "clientes")}${id === "vencido" ? ", com multa e juros" : ""}</small></a>`;
    return `
      <div><span class="rotulo">Total em aberto</span><strong>${reais(KX.soma(abertos))}</strong>
        <div class="proporcao" aria-hidden="true">${[["vencido", venc], ["avencer", avencer]].map(([id, l]) =>
          l.length ? `<i class="cor-${id}" style="flex-grow:${KX.soma(l)}"></i>` : "").join("")}</div></div>
      ${bloco("vencido", "Vencido", venc)}${bloco("avencer", "A vencer", avencer)}${bloco("pago", "Pago no mês", pagos)}`;
  }

  function avisosHoje() {
    const l = KX.enviosDeHoje();
    return `
      <div class="cabeca"><h2>Avisos para enviar hoje</h2>
        ${l.length > 1 ? `<button type="button" class="btn btn-primary" data-k="todos" data-enviar-todos>Enviar os ${l.length}</button>` : ""}</div>
      ${l.length ? `<ul class="linhas">${l.map(({ c, e }) => `<li class="linha">
          <button type="button" class="linha-abre com-valor" data-ficha="${c.id}"><span>${esc(c.nome)}</span><span class="num">${reais(KX.devido(c))}</span><small>${e.nome}, ${KX.por(e.a)}</small></button>
          <button type="button" class="btn btn-contorno" data-k="env${c.id}" data-enviar="${c.id}" aria-label="Enviar aviso para ${esc(c.nome)}">Enviar</button>
        </li>`).join("")}</ul>`
        : `<p class="vazio-txt">Todos os avisos de hoje foram enviados.</p>`}`;
  }

  function semana() {
    const nomeDia = new Intl.DateTimeFormat("pt-BR", { weekday: "long" });
    return `
      <div class="cabeca"><h2>Vencimentos nos próximos 7 dias</h2></div>
      <ul class="dias">${[0, 1, 2, 3, 4, 5, 6].map((n) => {
        const l = KX.emAberto().filter((c) => c.venc === n), aberto = n === diaAberto && l.length;
        const nome = n === 0 ? "Hoje" : n === 1 ? "Amanhã" : nomeDia.format(KX.data(n)).replace("-feira", "").replace(/^./, (x) => x.toUpperCase());
        return `<li><button type="button" class="dia" data-k="dia${n}" data-dia="${n}" ${l.length ? `aria-expanded="${!!aberto}"` : "disabled"}>
            ${ic("chevron-right")}<span>${nome}<small>${KX.diaMes(n)}</small></span>
            <span class="num">${l.length ? reais(KX.soma(l)) : "Nenhum"}</span></button>
          ${aberto ? `<ul class="do-dia">${l.map((c) => `<li><button type="button" data-ficha="${c.id}"><span>${esc(c.nome)}</span>
            <span>${reais(KX.devido(c))}</span></button></li>`).join("")}</ul>` : ""}</li>`;
      }).join("")}</ul>`;
  }

  function sac() {
    const abertos = KX.chamados.filter((x) => x.etapa !== "resolvido").sort((a, b) => a.prazo - b.prazo);
    return `
      <div class="cabeca"><h2>Chamados com prazo mais perto</h2><a href="#sac">Ver todos</a></div>
      ${abertos.length ? `<ul class="linhas">${abertos.slice(0, 4).map((x) => `<li class="linha">
        <span class="linha-abre">${esc(x.texto)}<small>${esc(KX.clientes[x.cliente].nome)}, ${KX.assuntos[x.assunto].nome.toLowerCase()}</small></span>
        ${KX.prazo(x)}</li>`).join("")}</ul>` : `<p class="vazio-txt">Nenhum chamado aberto.</p>`}`;
  }

  function recebido() {
    const nomeMes = new Intl.DateTimeFormat("pt-BR", { month: "short" });
    const valores = [...KX.historico, KX.soma(KX.clientes.filter((c) => c.pago))];
    const max = Math.max(...valores, 1), ultimo = valores.length - 1;
    const curto = (v) => Math.round(v).toLocaleString("pt-BR");
    const mes = (i) => nomeMes.format(new Date(KX.hoje.getFullYear(), KX.hoje.getMonth() - (ultimo - i), 1)).replace(".", "");
    return `
      <div class="cabeca"><h2>Recebido por mês, em reais</h2></div>
      <ul class="grafico">${valores.map((v, i) => `<li class="${i === ultimo ? "parcial" : ""}">
        <span class="trilho"><b aria-hidden="true">${curto(v)}</b><span class="visually-hidden">${reais(v)}</span><i style="height:${Math.round(v / max * 150)}px"></i></span>
        <span class="mes">${mes(i)}</span></li>`).join("")}</ul>
      <p class="nota">${mes(ultimo).replace(/^./, (x) => x.toUpperCase())} vai até hoje.</p>`;
  }

  KX.telaInicio = {
    titulo: "Início",
    monta(el) {
      const data = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(KX.hoje);
      el.innerHTML = `
        <div class="abertura"><div><h1 id="t-inicio">Início</h1><p class="resumo">${data.replace(/^./, (x) => x.toUpperCase())}</p></div></div>
        <div class="painel numeros g-numeros"></div>
        <div class="colunas-inicio">
          <div class="coluna-inicio"><section class="painel g-avisos"></section><section class="painel g-sac"></section></div>
          <div class="coluna-inicio"><section class="painel g-semana"></section><section class="painel g-recebido"></section></div>
        </div>`;
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-dia],[data-enviar],[data-enviar-todos],[data-situacao]");
        if (!b) return;
        if (b.dataset.dia) { diaAberto = diaAberto === +b.dataset.dia ? -1 : +b.dataset.dia; pinta($(".g-semana", el), semana()); }
        else if (b.dataset.enviar) {
          const c = KX.clientes[b.dataset.enviar];
          KX.enviar(c, KX.proximoEnvio(c));
          KX.atualizaTela();
        } else if (b.dataset.situacao) KX.filtraClientes({ situacao: b.dataset.situacao });
        else {
          const l = KX.enviosDeHoje();
          l.forEach(({ c, e }) => { c.enviados[e.chave] = true; });
          KX.recado(`Simulação: ${l.length} avisos marcados como enviados. Nada foi enviado de verdade.`);
          KX.atualizaTela();
        }
      });
    },
    atualiza(el) {
      for (const [k, f] of Object.entries({ numeros, avisos: avisosHoje, semana, sac, recebido })) pinta($(`.g-${k}`, el), f());
    },
  };
})();
