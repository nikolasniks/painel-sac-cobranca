"use strict";
(() => {
  const { $, ic, reais, plural, esc, pinta, semAcento } = KX;
  const filtro = { busca: "", tipo: "todos", situacao: "todas" };
  const ordem = { campo: "venc", sentido: 1 };
  let el;

  const TIPOS = [["todos", "Todos"], ["proSoluto", "Pró-soluto"], ["agua", "Água"]];
  const SITUACOES = [["todas", "Todos"], ["vencido", "Vencido"], ["avencer", "A vencer"], ["pago", "Pago"]];
  const COLUNAS = [["cli", "Cliente", "nome"], ["tipo", "Tipo"], ["sit", "Situação"], ["aviso", "Aviso atual"], ["venc", "Vencimento", "venc"], ["val", "Valor atual", "valor"]];

  /* tudo menos a situação: serve para a lista e para a contagem de cada guia */
  function filtrados() {
    const q = semAcento(filtro.busca.trim());
    return KX.clientes.filter((c) => (filtro.tipo === "todos" || c.tipo === filtro.tipo) &&
      (!q || semAcento(`${c.nome} ${c.local} ${c.unidade}`).includes(q)));
  }
  const naSituacao = (l, s) => (s === "todas" ? l : l.filter((c) => KX.situacao(c).id === s));

  function lista() {
    const base = filtrados(), l = naSituacao(base, filtro.situacao);
    /* pelo vencimento, quem já pagou vai para o fim: primeiro quem falta cobrar */
    l.sort((a, b) => (ordem.campo === "venc" && a.pago - b.pago) || ordem.sentido * (ordem.campo === "nome" ? a.nome.localeCompare(b.nome, "pt-BR") : ordem.campo === "valor" ? KX.devido(a) - KX.devido(b) : a.venc - b.venc) || a.id - b.id);
    $(".contagem", el).textContent = `${plural(l.length, "cliente", "clientes")}, ${reais(KX.soma(l))}`;
    pinta($(".f-situacao", el), SITUACOES.map(([v, t]) =>
      `<button type="button" data-k="s-${v}" data-situacao="${v}" aria-pressed="${filtro.situacao === v}">${t}<span>${naSituacao(base, v).length}</span></button>`).join(""));
    pinta($(".f-tipo", el), TIPOS.map(([v, t]) =>
      `<button type="button" data-k="t-${v}" data-tipo="${v}" aria-pressed="${filtro.tipo === v}">${t}</button>`).join(""));
    pinta($("thead", el), `<tr>${COLUNAS.map(([id, nome, campo]) => {
      const marca = campo && campo === ordem.campo ? ` aria-sort="${ordem.sentido > 0 ? "ascending" : "descending"}"` : "";
      return `<th scope="col" class="t-${id}"${marca}>${campo ? `<button type="button" data-k="o-${campo}" data-ordem="${campo}">${nome}${ic("chevron-right")}</button>` : nome}</th>`;
    }).join("")}</tr>`);
    pinta($("tbody", el), l.map((c) => {
      const s = KX.situacao(c), a = KX.avisoAtual(c);
      return `<tr data-ficha="${c.id}">
        <td class="t-cli"><button type="button" class="t-abre" data-k="cli${c.id}">${esc(c.nome)}<small>${KX.onde(c)}</small></button></td>
        <td class="t-tipo">${KX.tipos[c.tipo].nome}</td>
        <td class="t-sit"><span class="selo selo-${s.id}">${s.nome}</span></td>
        <td class="t-aviso">${a ? a.nome : c.pago ? "Encerrado" : "Nenhum ainda"}</td>
        <td class="t-venc"><span class="so-celular">${KX.tipos[c.tipo].nome}, </span>${KX.diaMes(c.venc)}</td>
        <td class="t-val">${reais(KX.devido(c))}</td></tr>`;
    }).join(""));
    $(".sem-resultado", el).hidden = l.length > 0;
    $(".t-clientes", el).hidden = l.length === 0;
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
        <div class="abertura"><div><h1 id="t-clientes">Clientes</h1><p class="resumo contagem" aria-live="polite"></p></div></div>
        <div class="painel">
          <div class="guias f-situacao" role="group" aria-label="Situação"></div>
          <div class="filtros">
            <label class="busca">${ic("search")}<span class="visually-hidden">Buscar cliente</span>
              <input class="form-control" id="busca" type="search" placeholder="Nome, residencial ou unidade" autocomplete="off" enterkeyhint="search"></label>
            <div class="segmento f-tipo" role="group" aria-label="Tipo de cobrança"></div>
          </div>
          <table class="tabela t-clientes"><thead></thead><tbody></tbody></table>
          <div class="vazio-txt sem-resultado" hidden><p>Nenhum cliente com esses filtros.</p>
            <button type="button" class="btn btn-contorno mt-2" data-limpar>Limpar filtros</button></div>
        </div>`;
      $("#busca", el).addEventListener("input", (e) => { filtro.busca = e.target.value; lista(); });
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-tipo],[data-situacao],[data-limpar],[data-ordem]");
        if (!b) return;
        const d = b.dataset;
        if (d.tipo) filtro.tipo = d.tipo;
        else if (d.situacao) filtro.situacao = d.situacao;
        else if (d.ordem) { ordem.sentido = ordem.campo === d.ordem ? -ordem.sentido : 1; ordem.campo = d.ordem; }
        else { KX.filtraClientes({}); $("#busca", el).focus(); }
        lista();
      });
    },
    atualiza: lista,
  };

  /* --- ficha do cliente --- */
  let aberto = null;
  function ficha() {
    const c = aberto, s = KX.situacao(c), e = KX.encargos(c), prox = KX.proximoEnvio(c);
    $("#ficha-nome").textContent = c.nome;
    $("#ficha-local").textContent = `${c.local}, ${c.unidade}`;
    pinta($("#ficha-corpo"), `
      <div class="ficha-rola">
        <div class="ficha-total"><strong>${reais(e.total)}</strong><span class="selo selo-${s.id}">${s.nome}</span></div>
        <dl class="contas">
          <div><dt>${KX.tipos[c.tipo].nome}</dt><dd>${esc(c.parcela)}</dd></div>
          <div><dt>Vencimento</dt><dd>${KX.diaMes(c.venc)}</dd></div>
          <div><dt>Valor original</dt><dd>${reais(c.valor)}</dd></div>
          ${e.multa ? `<div><dt>Multa</dt><dd>${reais(e.multa)}</dd></div>` : ""}
          ${e.juros ? `<div><dt>Juros</dt><dd>${reais(e.juros)}</dd></div>` : ""}
        </dl>
        ${c.pago ? `<p class="resumo">Parcela paga. Os avisos foram encerrados.</p>` : `
        <h3>Avisos</h3>
        ${KX.avisosLigados().length ? "" : `<p class="resumo">Todos os avisos estão desligados.</p>`}
        <ol class="historico">${KX.envios(c).filter((v, i, l) => !v.repeticao || i >= l.length - 2).map((v) => {
          const passou = v.dias < -c.venc, feito = passou || c.enviados[v.chave], hoje = v.dias === -c.venc;
          const dia = KX.diaMes(c.venc + v.dias);
          const texto = c.enviados[v.chave] ? "Enviado hoje" : passou ? `Enviado em ${dia}` : hoje ? "Sai hoje" : `Previsto para ${dia}`;
          return `<li class="${feito ? "feito" : v.chave === prox?.chave ? "proximo" : ""}"><i>${feito ? ic("check-lg") : ""}</i>
            <span>${v.nome}<small>${texto} ${KX.por(v.a)}</small></span></li>`;
        }).join("")}</ol>
        ${prox ? `<h3 class="mb-2">Próxima mensagem</h3><p class="balao">${esc(KX.mensagem(prox.a, c))}</p>` : ""}`}
      </div>
      ${c.pago ? "" : `<div class="acoes">
        ${prox ? `<button type="button" class="btn btn-primary" data-k="f-env" data-acao="enviar">Enviar próximo aviso</button>` : ""}
        <button type="button" class="btn btn-contorno" data-k="f-pago" data-acao="pago">Marcar como pago</button></div>`}`);
  }

  KX.abreFicha = (id) => {
    aberto = KX.clientes[id];
    ficha();
    bootstrap.Offcanvas.getOrCreateInstance($("#ficha")).show();
  };
  KX.ligaFicha = () => $("#ficha-corpo").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-acao]");
    if (!b) return;
    if (b.dataset.acao === "enviar") KX.enviar(aberto, KX.proximoEnvio(aberto));
    else { aberto.pago = true; KX.recado(`${aberto.nome}: parcela marcada como paga neste exemplo.`); }
    ficha();
    if (!$("#ficha").contains(document.activeElement)) $("#ficha").focus();
    KX.atualizaTela();
  });
})();
