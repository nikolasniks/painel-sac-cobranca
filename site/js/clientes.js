"use strict";
(() => {
  const { $, ic, reais, plural, esc, pinta, semAcento } = KX;
  const filtro = { busca: "", tipo: "todos", situacao: "todas" };
  let el;

  const TIPOS = [["todos", "Todos"], ["proSoluto", "Pró-soluto"], ["agua", "Água"]];
  const SITUACOES = [["todas", "Todas"], ["vencido", "Vencido"], ["avencer", "A vencer"], ["pago", "Pago"]];

  const botoes = (nome, lista) => lista.map(([v, t]) =>
    `<button type="button" data-k="${nome}-${v}" data-${nome}="${v}" aria-pressed="${filtro[nome] === v}">${
      nome === "situacao" && v !== "todas" ? `<i class="ponto cor-${v}"></i>` : ""}${t}</button>`).join("");

  function lista() {
    const q = semAcento(filtro.busca.trim());
    const l = KX.clientes.filter((c) =>
      (filtro.tipo === "todos" || c.tipo === filtro.tipo) &&
      (filtro.situacao === "todas" || KX.situacao(c).id === filtro.situacao) &&
      (!q || semAcento(`${c.nome} ${c.local} ${c.unidade}`).includes(q)));
    $(".contagem", el).textContent = `${plural(l.length, "cliente", "clientes")}, ${reais(KX.soma(l))}`;
    pinta($(".lista-clientes", el), l.length ? l.map((c) => {
      const s = KX.situacao(c), a = KX.avisoAtual(c);
      return `<li><button type="button" class="cliente" data-k="cli${c.id}" data-ficha="${c.id}">
        <span class="c-nome">${esc(c.nome)}<small>${esc(c.local)}, ${esc(c.unidade)}</small></span>
        <span class="c-tipo">${ic(KX.tipos[c.tipo].icone)}${KX.tipos[c.tipo].nome}</span>
        <span class="c-sit"><i class="ponto cor-${s.id}"></i>${s.nome}</span>
        <span class="c-aviso">${a ? a.nome : c.pago ? "Encerrado" : "Sem aviso ainda"}</span>
        <strong class="c-valor">${reais(c.valor)}</strong>
        <span class="c-seta">${ic("chevron-right")}</span></button></li>`;
    }).join("") : `<li class="vazio-txt">Nenhum cliente com esses filtros. <button type="button" class="btn btn-outline-light btn-sm" data-limpar>Limpar filtros</button></li>`);
  }

  function filtros() {
    pinta($(".f-tipo", el), botoes("tipo", TIPOS));
    pinta($(".f-situacao", el), botoes("situacao", SITUACOES));
  }

  KX.filtraClientes = (novo) => {
    Object.assign(filtro, { busca: "", tipo: "todos", situacao: "todas" }, novo);
    if (el) $("#busca", el).value = filtro.busca;
  };

  KX.telaClientes = {
    titulo: "Clientes",
    monta(tela) {
      el = tela;
      el.innerHTML = `
        <div class="abertura"><h1 id="t-clientes">Clientes</h1><p class="resumo contagem" aria-live="polite"></p></div>
        <div class="filtros">
          <label class="busca">${ic("search")}<span class="visually-hidden">Buscar cliente</span>
            <input class="form-control" id="busca" type="search" placeholder="Nome, residencial ou unidade" autocomplete="off" enterkeyhint="search"></label>
          <div class="segmento f-tipo" role="group" aria-label="Tipo de cobrança"></div>
          <div class="segmento f-situacao" role="group" aria-label="Situação"></div>
        </div>
        <div class="cartao cartao-lista">
          <div class="titulos" aria-hidden="true"><span>Cliente</span><span>Tipo</span><span>Situação</span><span>Aviso atual</span><span>Valor</span></div>
          <ul class="lista-clientes"></ul>
        </div>`;
      $("#busca", el).addEventListener("input", (e) => { filtro.busca = e.target.value; lista(); });
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-tipo],[data-situacao],[data-limpar]");
        if (!b) return;
        if (b.dataset.tipo) filtro.tipo = b.dataset.tipo;
        else if (b.dataset.situacao) filtro.situacao = b.dataset.situacao;
        else { KX.filtraClientes({}); $("#busca", el).focus(); }
        filtros(); lista();
      });
    },
    atualiza() { filtros(); lista(); },
  };

  /* --- ficha do cliente --- */
  let aberto = null;
  function ficha() {
    const c = aberto, s = KX.situacao(c), e = KX.encargos(c), prox = KX.proximoAviso(c);
    $("#ficha-nome").textContent = c.nome;
    pinta($("#ficha-corpo"), `
      <p class="ficha-local">${esc(c.local)}, ${esc(c.unidade)}</p>
      <p class="ficha-sit"><i class="ponto cor-${s.id}"></i>${s.nome}</p>
      <p class="numerao">${reais(e.total)}</p>
      <dl class="contas">
        <div><dt>${KX.tipos[c.tipo].nome}</dt><dd>${esc(c.parcela)}</dd></div>
        <div><dt>Vencimento</dt><dd>${KX.diaMes(c.venc)}</dd></div>
        <div><dt>Valor original</dt><dd>${reais(c.valor)}</dd></div>
        ${e.multa ? `<div><dt>Multa</dt><dd>${reais(e.multa)}</dd></div>` : ""}
        ${e.juros ? `<div><dt>Juros</dt><dd>${reais(e.juros)}</dd></div>` : ""}
      </dl>
      ${c.pago ? `<p class="vazio-txt">Parcela paga. Os avisos foram encerrados.</p>` : `
      <h3>Avisos</h3>
      ${KX.avisosLigados().length ? "" : `<p class="vazio-txt">Todos os avisos estão desligados.</p>`}
      <ol class="historico">${KX.avisosLigados().map((a) => {
        const passou = a.dias < -c.venc, feito = passou || c.enviados[a.id], hoje = a.dias === -c.venc;
        const dia = KX.diaMes(c.venc + a.dias);
        const texto = c.enviados[a.id] ? "Enviado hoje" : passou ? `Enviado em ${dia}` : hoje ? "Sai hoje" : `Previsto para ${dia}`;
        return `<li class="${feito ? "feito" : a === prox ? "proximo" : ""}"><i>${feito ? ic("check-lg") : ""}</i>
          <span>${a.nome}<small>${texto}, por ${KX.canais[a.canal].nome}</small></span></li>`;
      }).join("")}</ol>
      ${prox ? `<blockquote class="balao">${esc(KX.mensagem(prox, c))}</blockquote>` : ""}
      <div class="acoes">
        ${prox ? `<button type="button" class="btn btn-primary" data-k="f-env" data-acao="enviar">${ic("send")}Enviar "${prox.nome}"</button>` : ""}
        <button type="button" class="btn btn-outline-light" data-k="f-pago" data-acao="pago">${ic("check-lg")}Marcar como pago</button>
      </div>`}`);
  }

  KX.abreFicha = (id) => {
    aberto = KX.clientes[id];
    ficha();
    bootstrap.Offcanvas.getOrCreateInstance($("#ficha")).show();
  };
  KX.ligaFicha = () => $("#ficha-corpo").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-acao]");
    if (!b) return;
    if (b.dataset.acao === "enviar") KX.enviar(aberto, KX.proximoAviso(aberto));
    else { aberto.pago = true; KX.recado(`${aberto.nome}: parcela marcada como paga neste exemplo.`); }
    ficha();
    if (!$("#ficha").contains(document.activeElement)) $("#ficha").focus();
    KX.atualizaTela();
  });
})();
