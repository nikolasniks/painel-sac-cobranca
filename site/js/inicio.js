"use strict";
(() => {
  const { $, ic, reais, plural, esc, pinta } = KX;
  let diaAberto = 0, verTabela = false;

  const saudacao = () => {
    const h = new Date().getHours();
    return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  };

  function cobranca() {
    const abertos = KX.emAberto();
    const venc = abertos.filter((c) => c.venc < 0), avencer = abertos.filter((c) => c.venc >= 0);
    const pagos = KX.clientes.filter((c) => c.pago);
    const partes = [["vencido", "Vencido", venc], ["avencer", "A vencer", avencer], ["pago", "Pago no mês", pagos]];
    return `
      <h2>Cobrança</h2>
      <p class="numerao">${reais(KX.soma(abertos))}</p>
      <p>em aberto</p>
      <div class="faixa-situacao" aria-hidden="true">
        ${partes.map(([id, , l]) => l.length ? `<i class="cor-${id}" style="flex-grow:${KX.soma(l)}"></i>` : "").join("")}
      </div>
      <ul class="legenda">
        ${partes.map(([id, nome, l]) => `<li><a href="#clientes" data-situacao="${id}">
          <i class="ponto cor-${id}"></i><span>${nome}</span>
          <strong>${reais(KX.soma(l))}</strong><small>${plural(l.length, "cliente", "clientes")}</small>
        </a></li>`).join("")}
      </ul>`;
  }

  function semana() {
    const letra = new Intl.DateTimeFormat("pt-BR", { weekday: "short" });
    const doDia = (n) => KX.emAberto().filter((c) => c.venc === n);
    const lista = doDia(diaAberto);
    return `
      <h2>Vencimentos da semana</h2>
      <div class="semana" role="group" aria-label="Escolha o dia">
        ${[0, 1, 2, 3, 4, 5, 6].map((n) => {
          const d = KX.data(n), qtd = doDia(n).length;
          return `<button type="button" data-k="dia${n}" data-dia="${n}" aria-pressed="${n === diaAberto}"
            aria-label="${KX.diaMes(n)}, ${plural(qtd, "vencimento", "vencimentos")}">
            <span>${n ? letra.format(d).replace(".", "") : "hoje"}</span><b>${d.getDate()}</b>
            <i class="ponto ${qtd ? "cor-avencer" : "vazio"}"></i></button>`;
        }).join("")}
      </div>
      ${lista.length ? `<ul class="linhas">${lista.map((c) => `<li><button type="button" class="linha" data-ficha="${c.id}">
          ${ic(KX.tipos[c.tipo].icone)}<span class="cresce">${esc(c.nome)}<small>${esc(c.local)}, ${esc(c.unidade)}</small></span>
          <strong>${reais(c.valor)}</strong></button></li>`).join("")}</ul>`
        : `<p class="vazio-txt">Nenhuma parcela vence em ${KX.diaMes(diaAberto)}.</p>`}`;
  }

  function avisosHoje() {
    const l = KX.avisosDeHoje();
    return `
      <div class="cabeca"><h2>Avisos para hoje</h2><a class="btn btn-outline-light btn-sm" href="#avisos">Ver a régua</a></div>
      ${l.length ? `<ul class="linhas">${l.map(({ c, a }) => `<li class="linha">
          ${ic(KX.canais[a.canal].icone)}<span class="cresce">${esc(c.nome)}<small>${a.nome}, por ${KX.canais[a.canal].nome}</small></span>
          <button type="button" class="btn btn-outline-light btn-quadrado" data-k="env${c.id}" data-enviar="${c.id}" aria-label="Enviar aviso para ${esc(c.nome)}">${ic("send")}</button>
        </li>`).join("")}</ul>`
        : `<p class="vazio-txt">Tudo enviado. Os próximos avisos saem conforme os vencimentos.</p>`}`;
  }

  function sac() {
    const abertos = KX.chamados.filter((x) => x.etapa !== "resolvido").sort((a, b) => a.prazo - b.prazo);
    return `
      <div class="cabeca"><h2>Chamados do SAC</h2><a class="btn btn-outline-light btn-sm" href="#sac">Ver todos</a></div>
      <ul class="linhas">${abertos.slice(0, 4).map((x) => `<li class="linha">
        ${ic(KX.assuntos[x.assunto].icone)}<span class="cresce">${esc(x.texto)}<small>${esc(KX.clientes[x.cliente].nome)}</small></span>
        ${KX.prazo(x)}</li>`).join("")}</ul>
      ${abertos.length ? "" : `<p class="vazio-txt">Nenhum chamado aberto.</p>`}`;
  }

  function recebido() {
    const nomeMes = new Intl.DateTimeFormat("pt-BR", { month: "short" });
    const valores = [...KX.historico, KX.soma(KX.clientes.filter((c) => c.pago))];
    const meses = valores.map((v, i) => {
      const d = new Date(KX.hoje.getFullYear(), KX.hoje.getMonth() - (valores.length - 1 - i), 1);
      return { v, nome: nomeMes.format(d).replace(".", ""), atual: i === valores.length - 1 };
    });
    const max = Math.max(...valores);
    return `
      <div class="cabeca"><h2>Recebido por mês</h2>
        <button type="button" class="btn btn-outline-light btn-sm" data-k="tab" data-tabela aria-pressed="${verTabela}">${ic(verTabela ? "bar-chart" : "table")}${verTabela ? "Ver gráfico" : "Ver tabela"}</button></div>
      ${verTabela ? `<table class="table tabela-mes"><thead><tr><th scope="col">Mês</th><th scope="col">Recebido</th></tr></thead>
          <tbody>${meses.map((m) => `<tr><th scope="row">${m.nome}${m.atual ? " (até hoje)" : ""}</th><td>${reais(m.v)}</td></tr>`).join("")}</tbody></table>`
        : `<div class="colunas">${meses.map((m) => `
          <button type="button" class="coluna${m.atual ? " atual" : ""}" aria-label="${m.nome}: ${reais(m.v)}">
            <span class="valor">${reais(m.v)}</span>
            <span class="trilho"><i style="height:${(m.v / max * 100).toFixed(1)}%"></i></span>
            <span class="mes">${m.nome}</span></button>`).join("")}</div>
          <p class="nota">O último mês ainda está em andamento.</p>`}`;
  }

  KX.telaInicio = {
    titulo: "Início",
    monta(el) {
      el.innerHTML = `
        <div class="abertura"><h1 id="t-inicio"></h1><p class="resumo"></p></div>
        <div class="grade-inicio">
          <article class="cartao g-cobranca"></article><article class="cartao g-semana"></article>
          <article class="cartao g-avisos"></article><article class="cartao g-sac"></article>
          <article class="cartao g-recebido"></article>
        </div>
        <footer class="assinatura">É do povo. Pode confiar.</footer>`;
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-dia],[data-enviar],[data-tabela],[data-situacao]");
        if (!b) return;
        if (b.dataset.dia) { diaAberto = +b.dataset.dia; pinta($(".g-semana", el), semana()); }
        else if (b.dataset.enviar) {
          const c = KX.clientes[b.dataset.enviar];
          KX.enviar(c, KX.proximoAviso(c));
          this.atualiza(el);
        } else if (b.dataset.situacao) KX.filtraClientes({ situacao: b.dataset.situacao });
        else { verTabela = !verTabela; pinta($(".g-recebido", el), recebido()); }
      });
    },
    atualiza(el) {
      const avisos = KX.avisosDeHoje().length, novos = KX.chamados.filter((x) => x.etapa === "novo").length;
      $("h1", el).textContent = `${saudacao()}, equipe Koex`;
      $(".resumo", el).textContent = `${avisos === 1 ? "1 aviso sai" : `${avisos} avisos saem`} hoje e ${novos === 1 ? "1 chamado espera" : `${novos} chamados esperam`} resposta.`;
      for (const [k, f] of Object.entries({ cobranca, semana, avisos: avisosHoje, sac, recebido })) pinta($(`.g-${k}`, el), f());
    },
  };
})();
