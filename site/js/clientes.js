"use strict";
(() => {
  const { $, ic, reais, plural, esc, pinta, semAcento, canto } = KX;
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

  const lista = () => KX.comMovimento($(".com-guias", el), "tr, .sem-resultado", desenha);
  function desenha() {
    const base = filtrados(), l = naSituacao(base, filtro.situacao);
    /* pelo vencimento, quem já pagou vai para o fim: primeiro quem falta cobrar */
    l.sort((a, b) => (ordem.campo === "venc" && a.pago - b.pago) || ordem.sentido * (ordem.campo === "nome" ? a.nome.localeCompare(b.nome, "pt-BR") : ordem.campo === "valor" ? KX.devido(a) - KX.devido(b) : a.venc - b.venc) || a.id - b.id);
    $(".contagem", el).textContent = `${plural(l.length, "cliente", "clientes")}, ${reais(KX.soma(l))}`;
    pinta($(".f-situacao", el), SITUACOES.map(([v, t]) =>
      `<button type="button" data-k="s-${v}" data-situacao="${v}" aria-pressed="${filtro.situacao === v}">${t}<span>${naSituacao(base, v).length}</span></button>`).join(""));
    pinta($(".f-tipo", el), TIPOS.map(([v, t]) =>
      `<button type="button" data-k="t-${v}" data-tipo="${v}" aria-pressed="${filtro.tipo === v}">${t}</button>`).join(""));
    pinta($("thead", el), `<tr data-k="cab">${COLUNAS.map(([id, nome, campo]) => {
      const marca = campo && campo === ordem.campo ? ` aria-sort="${ordem.sentido > 0 ? "ascending" : "descending"}"` : "";
      return `<th scope="col" class="t-${id}"${marca}>${campo ? `<button type="button" data-k="o-${campo}" data-ordem="${campo}">${nome}${ic("chevron-right")}</button>` : nome}</th>`;
    }).join("")}</tr>`);
    pinta($("tbody", el), l.map((c) => {
      const s = KX.situacao(c), a = KX.avisoAtual(c);
      return `<tr data-ficha="${c.id}">
        <td class="t-cli"><button type="button" class="t-abre" data-k="cli${c.id}">${esc(c.nome)}<small>${KX.onde(c)}</small></button></td>
        <td class="t-tipo">${KX.tipos[c.tipo].nome}</td>
        <td class="t-sit"><span class="selo selo-${s.id}">${s.nome}</span></td>
        <td class="t-aviso">${a ? esc(a.nome) : c.pago ? "Encerrado" : "Nenhum ainda"}</td>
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

  /* mostra onde o cliente novo entrou na lista: rola até ele e acende a linha por um instante */
  KX.destacaCliente = async (id) => {
    const linha = el && $(`tbody tr[data-ficha="${id}"]`, el);
    if (!linha?.getClientRects().length) return;
    $(".t-abre", linha).focus({ preventScroll: true });
    await Promise.allSettled($(".com-guias", el).getAnimations().map((a) => a.finished)); // antes de crescer, a página não tem para onde rolar
    if (!linha.getClientRects().length) return; // saiu da tela nesse meio tempo
    const r = linha.getBoundingClientRect(), calmo = KX.calmo();
    if (r.top < $(".barra").offsetHeight + 60 || r.bottom > innerHeight - 100) linha.scrollIntoView({ block: "center", behavior: calmo ? "instant" : "smooth" });
    if (!calmo) linha.animate([{ backgroundColor: "rgba(254, 87, 42, .34)" }, { backgroundColor: "rgba(254, 87, 42, .34)", offset: .5 }, {}], { duration: 3200, easing: "ease-in-out" });
  };

  KX.telaClientes = {
    titulo: "Clientes",
    monta(tela) {
      el = tela;
      el.innerHTML = `
        <div class="abertura painel"><div><h1 id="t-clientes">Clientes</h1><p class="resumo contagem" aria-live="polite"></p></div>
          <button type="button" class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#novo-cliente" aria-label="Cadastrar cliente">${ic("plus-lg")}<span>Cadastrar<span class="so-largo"> cliente</span></span></button></div>
        <div class="painel com-guias">${canto("people")}
          <div class="guias f-situacao" role="group" aria-label="Situação"></div>
          <div class="filtros">
            <label class="busca">${ic("search")}<span class="visually-hidden">Buscar cliente</span>
              <input class="form-control" id="busca" type="search" placeholder="Nome, residencial ou unidade" autocomplete="off" enterkeyhint="search"></label>
            <div class="segmento f-tipo" role="group" aria-label="Tipo de cobrança"></div>
          </div>
          <table class="tabela t-clientes"><thead></thead><tbody></tbody></table>
          <div class="vazio-txt sem-resultado" data-k="vazio" hidden><p>Nenhum cliente com esses filtros.</p>
            <button type="button" class="btn btn-contorno mt-2" data-limpar>Limpar filtros</button></div>
        </div>`;
      /* o cabeçalho da tabela só ganha fundo quando fica preso no alto */
      new IntersectionObserver(([x]) => $(".t-clientes", el).classList.toggle("presa", !x.isIntersecting && x.boundingClientRect.top < innerHeight / 2),
        { rootMargin: `-${$(".barra").offsetHeight + 1}px 0px 0px` }).observe($(".filtros", el));
      $("#busca", el).value = filtro.busca;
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

  /* --- ficha do cliente: um card pequeno, com a cobrança, os avisos e os documentos --- */
  let aberto = null, parte = "cobranca", todos = false, avisoDocs = "", redesenha = null, cresce = null;
  const PARTES = [["cobranca", "Cobrança"], ["avisos", "Avisos"], ["documentos", "Documentos"]];

  function cobranca(c, e, prox) {
    const proximo = prox ? `${prox.nome}, ${prox.dias === -c.venc ? "hoje" : KX.diaMes(c.venc + prox.dias)}` : KX.parado(c) ? "Bot pausado" : KX.noLimite(c) ? "Nenhum, chegou ao limite" : "Nenhum";
    return KX.linhas([[KX.tipos[c.tipo].nome, c.parcela], ["Vencimento", KX.diaMes(c.venc)], ["Valor original", reais(c.valor)],
        ["Multa", e.multa && reais(e.multa)], ["Juros", e.juros && reais(e.juros)], !c.pago && ["Próximo aviso", proximo]])
      + (c.contato ? KX.linhas([["WhatsApp", c.contato.fone], ["E-mail", c.contato.email], ["CPF ou CNPJ", c.doc]]) : "")
      + (c.pago ? `<p class="resumo">Parcela paga. Os avisos foram encerrados.</p>` : "");
  }

  function avisos(c, prox) {
    const l = KX.envios(c).filter((v, i, t) => (!v.repeticao || i >= t.length - 2) && (v.dias >= -c.venc || KX.saiu(c, v)));
    /* para o card continuar pequeno: os 2 últimos enviados e os 2 próximos */
    const meio = l.findIndex((v) => !KX.saiu(c, v)), corte = meio < 0 ? l.length : meio;
    const perto = todos || l.length <= 5 ? l : l.slice(Math.max(0, corte - 2), corte + 2);
    return `<div class="ficha-fluxo"><span>${c.fluxo ? "Fluxo próprio" : "Fluxo padrão"}${KX.parado(c) ? ", bot pausado" : ""}</span><button type="button" class="btn btn-contorno" data-acao="fluxo">Montar fluxo</button></div>
      ${KX.avisosLigados(c).length ? "" : `<p class="resumo">Todos os avisos estão desligados.</p>`}
      <ol class="historico">${perto.map((v) => {
        const feito = KX.saiu(c, v), dia = KX.diaMes(c.venc + v.dias);
        const texto = c.enviados[v.chave] ? "Enviado hoje" : feito && v.dias < -c.venc ? `<span class="visually-hidden">Enviado em </span>${dia}` : v.dias === -c.venc ? "Sai hoje" : `Previsto ${dia}`;
        return `<li class="${feito ? "feito" : v.chave === prox?.chave ? "proximo" : ""}"><i>${feito ? ic("check-lg") : ""}</i><span>${esc(v.nome)}</span><small>${texto} ${KX.por(v)}</small></li>`;
      }).join("")}</ol>
      ${l.length > 5 ? `<button type="button" class="link" data-k="f-todos" data-todos aria-expanded="${todos}">${todos ? "Ver só os mais próximos" : `Ver os ${l.length} avisos`}</button>` : ""}
      ${prox ? `<h3 class="mb-2">Próxima mensagem</h3><p class="balao">${esc(KX.mensagem(prox.a, c))}</p>` : ""}`;
  }

  function ficha() {
    const c = aberto, s = KX.situacao(c), e = KX.encargos(c), prox = KX.proximoEnvio(c);
    if (c.pago && parte === "avisos") parte = "cobranca";
    const partes = PARTES.filter(([id]) => !c.pago || id !== "avisos"), quantos = c.docs?.length;
    $("#ficha-nome").textContent = c.nome;
    $("#ficha-local").textContent = `${c.local}, ${c.unidade}`;
    pinta($("#ficha-corpo"), `
      <div class="ficha-rola">
        <div class="ficha-total"><strong>${reais(e.total)}</strong><span class="selo selo-${s.id}">${s.nome}</span></div>
        <div class="segmento" role="group" aria-label="O que ver">${partes.map(([id, nome]) =>
          `<button type="button" data-k="parte-${id}" data-parte="${id}" aria-pressed="${parte === id}">${nome}${id === "documentos" && quantos ? `<span class="conta">${quantos}</span>` : ""}</button>`).join("")}</div>
        <div class="ficha-parte">${parte === "avisos" ? avisos(c, prox) : parte === "documentos" ? KX.listaDocs(c, avisoDocs) : cobranca(c, e, prox)}</div>
      </div>
      ${c.pago ? "" : `<div class="acoes">
        ${prox ? `<button type="button" class="btn ${KX.semEnvioHoje() ? `btn-contorno" disabled>Sem envio hoje` : `btn-primary" data-k="f-env" data-acao="enviar">Enviar aviso`}</button>` : ""}
        <button type="button" class="btn btn-contorno" data-k="f-pago" data-acao="pago">Marcar como pago</button></div>`}`);
  }

  /* o que muda some, o card cresce ou encolhe devagar sem sair do centro, e o novo aparece */
  async function trocaFicha(sel) {
    if (redesenha) { redesenha.sel = sel === "#ficha-corpo" ? sel : redesenha.sel; return; } // o desenho que já vem usa o estado mais novo
    const card = $("#ficha .modal-content"), calmo = KX.calmo();
    redesenha = { sel };
    if (!calmo) await $(sel).animate([{ opacity: getComputedStyle($(sel)).opacity }, { opacity: 0 }], { duration: 240, easing: "ease-in-out", fill: "forwards" }).finished.catch(() => {});
    sel = redesenha.sel;
    redesenha = null;
    const antes = card.offsetHeight;
    cresce?.cancel();
    ficha();
    $("#ficha-corpo").getAnimations().forEach((a) => a.cancel());
    if (!$("#ficha").contains(document.activeElement)) $("#ficha").focus();
    KX.aparece($(sel));
    const depois = card.offsetHeight;
    if (calmo || !antes || antes === depois) return;
    const tempo = { duration: 560, easing: "cubic-bezier(.3, .1, .2, 1)" };
    cresce = card.animate([{ height: `${antes}px` }, { height: `${depois}px` }], tempo);
    $(".ficha-rola").animate([{ overflowY: "hidden" }, { overflowY: "hidden" }], tempo); // sem barra de rolagem enquanto cresce
  }

  KX.abreFicha = (id) => {
    aberto = KX.clientes[id];
    parte = "cobranca";
    todos = false;
    avisoDocs = "";
    ficha();
    bootstrap.Modal.getOrCreateInstance($("#ficha")).show();
  };
  KX.fechaFicha = () => bootstrap.Modal.getInstance($("#ficha"))?.hide();
  function tiraDoc(c, id) {
    const i = c.docs.findIndex((d) => d.id === id);
    if (i < 0) return;
    const [doc] = c.docs.splice(i, 1), mostra = () => { avisoDocs = ""; if (aberto === c) trocaFicha(".ficha-parte"); };
    mostra();
    KX.recado(`"${doc.nome}" saiu dos documentos.`, () => {
      c.docs.splice(i, 0, doc);
      mostra();
      KX.recado(`"${doc.nome}" voltou para os documentos.`);
    });
  }
  KX.ligaFicha = () => {
    KX.ligaDocs((arquivos) => {
      KX.semDesfazer();
      avisoDocs = KX.anexa(aberto, arquivos);
      parte = "documentos";
      trocaFicha(".ficha-parte");
    });
    $("#ficha-corpo").addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-acao],[data-parte],[data-todos],[data-anexa],[data-ver-doc],[data-tira-doc]");
      if (!b || (b.dataset.acao && aberto.pago) || (redesenha && b.dataset.acao === "enviar")) return; // clique duplo não envia dois avisos
      if ("anexa" in b.dataset) { $("#escolhe-docs").click(); return; }
      if (b.dataset.verDoc) { KX.verDoc(aberto, b.dataset.verDoc); return; }
      if (b.dataset.tiraDoc) { tiraDoc(aberto, b.dataset.tiraDoc); return; }
      if ("todos" in b.dataset) { todos = !todos; trocaFicha(".ficha-parte"); return; }
      if (b.dataset.parte) {
        if (parte === b.dataset.parte) return;
        parte = b.dataset.parte;
        avisoDocs = "";
        for (const x of b.parentElement.children) x.setAttribute("aria-pressed", x === b);
        trocaFicha(".ficha-parte");
        return;
      }
      if (b.dataset.acao === "fluxo") {
        KX.montaFluxo(aberto);
        KX.fechaFicha();
        if (location.hash === "#avisos") KX.atualizaTela(); else location.hash = "avisos";
        return;
      }
      const paga = b.dataset.acao === "pago";
      if (paga) { aberto.pago = true; KX.recado(`${aberto.nome}: parcela marcada como paga neste exemplo.`); }
      else KX.enviar(aberto, KX.proximoEnvio(aberto));
      KX.atualizaTela();
      trocaFicha(paga ? "#ficha-corpo" : ".ficha-parte");
    });
    /* ao fechar, o teclado volta para o cliente que estava aberto */
    $("#ficha").addEventListener("hidden.bs.modal", () => {
      if (document.activeElement === document.body) $(`.tela:not([hidden]) tr[data-ficha="${aberto.id}"] button`)?.focus({ preventScroll: true });
    });
  };
})();
