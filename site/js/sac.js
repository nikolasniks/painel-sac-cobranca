"use strict";
(() => {
  const { $, ic, plural, esc, pinta, canto } = KX;
  let el, assunto = "todos", seq = KX.chamados.length, saidas = 0;

  KX.prazo = (x) => {
    if (x.etapa === "resolvido") return `<span class="resumo">Resolvido</span>`;
    if (x.prazo < 0) return `<span class="selo selo-vencido">Atrasado ${plural(-x.prazo, "dia", "dias")}</span>`;
    return x.prazo === 0 ? `<span class="selo selo-avencer">Até hoje</span>` : `<span class="resumo text-nowrap">Até ${KX.diaMes(x.prazo)}</span>`;
  };

  /* abertos: o prazo mais curto primeiro. Resolvidos: o último a sair primeiro. */
  const daEtapa = (e) => KX.chamados.filter((x) => x.etapa === e.id && (assunto === "todos" || x.assunto === assunto))
    .sort((a, b) => (e.id === "resolvido" ? (b.saida || 0) - (a.saida || 0) : a.prazo - b.prazo));

  function cartao(x, e) {
    const c = KX.clientes[x.cliente], a = KX.assuntos[x.assunto];
    return `<li class="chamado${e.id !== "resolvido" && x.prazo < 0 ? " atrasado" : ""}" data-id="${x.id}" data-chamado="${x.id}">
      <p class="ch-sinais"><span>${ic(a.icone)}${a.nome}</span>${x.fotos.length ? `<span class="ch-fotos" title="${plural(x.fotos.length, "foto", "fotos")}">${ic("image")}${x.fotos.length}<span class="visually-hidden"> ${x.fotos.length > 1 ? "fotos" : "foto"}</span></span>` : ""}<span title="Chegou ${KX.por(x)}">${ic(KX.canais[x.canal].icone)}<span class="visually-hidden">Chegou ${KX.por(x)}</span></span></p>
      <h3><button type="button" class="ch-abre" data-k="ab-${x.id}">${esc(x.texto)}</button></h3>
      <p class="ch-quem">${esc(c.nome)}<small>${KX.onde(c)}</small></p>
      <div class="ch-pe">${KX.prazo(x)}<button type="button" class="btn btn-contorno" data-k="mv-${x.id}" data-mover="${x.id}" aria-label="${e.acao}: ${esc(x.texto)}">${e.acao}</button></div></li>`;
  }

  function quadro() {
    const abertos = KX.chamados.filter((x) => x.etapa !== "resolvido"), atrasados = abertos.filter((x) => x.prazo < 0).length;
    $(".contagem", el).textContent = `${plural(abertos.length, "aberto", "abertos")}, ${plural(atrasados, "atrasado", "atrasados")}`;
    pinta($(".f-assunto", el), [["todos", { nome: "Todos" }], ...Object.entries(KX.assuntos)].map(([k, a]) =>
      `<button type="button" data-k="as-${k}" data-assunto="${k}" aria-pressed="${assunto === k}">${a.nome}</button>`).join(""));
    pinta($(".etapas", el), KX.etapas.map((e) => {
      const l = daEtapa(e);
      return `<section class="painel etapa etapa-${e.id}" data-grupo="${e.id}" aria-label="${e.nome}"><div class="cabeca">${canto(e.icone)}<h2>${e.nome}</h2><span class="resumo">${l.length}</span></div>
        ${l.length ? `<ul>${l.map((x) => cartao(x, e)).join("")}</ul>` : `<p class="vazio-txt" data-k="vazio-${e.id}">Nenhum chamado aqui.</p>`}</section>`;
    }).join(""));
  }

  /* o cartão que mudou de etapa sobe e viaja até a coluna nova; os outros se ajeitam no lugar */
  const comMovimento = (muda, id) => KX.comMovimento($(".etapas", el), ".chamado, .vazio-txt", () => { muda(); quadro(); KX.contaAbas(); }, id);

  const daVez = (x) => KX.etapas.find((e) => e.id === x.etapa);
  function move(x) {
    const prox = { novo: "andamento", andamento: "resolvido", resolvido: "andamento" }[x.etapa];
    const muda = () => { x.etapa = prox; if (prox === "resolvido") x.saida = ++saidas; };
    if (el && !el.hidden) comMovimento(muda, x.id);
    else { muda(); KX.atualizaTela(); }
    KX.recado(`"${x.texto}" foi para ${daVez(x).nome.toLowerCase()}.`);
  }

  /* --- detalhes do chamado: um card pequeno, com as fotos à vista --- */
  let visto = null, depois = null, fotosVistas = null;
  KX.abreChamado = (id) => {
    const x = visto = KX.chamados.find((c) => c.id === id), c = KX.clientes[x.cliente], a = KX.assuntos[x.assunto];
    $("#chamado-titulo").textContent = x.texto;
    $("#chamado-quem").textContent = c.nome;
    $("#chamado-topo").innerHTML = `<span>${ic(a.icone)}${a.nome}</span>${x.etapa === "resolvido" ? "" : KX.prazo(x)}`;
    $("#chamado-dados").innerHTML = KX.linhas([["Onde", `${c.local}, ${c.unidade}`], ["Etapa", daVez(x).um], ["Aberto em", KX.diaMes(-x.aberto)], ["Chegou por", KX.canais[x.canal].nome]]);
    $("#chamado-acao").textContent = daVez(x).acao;
    fotosVistas.mostra(x.fotos);
    bootstrap.Modal.getOrCreateInstance($("#chamado")).show();
  };
  KX.ligaChamado = () => {
    const modal = $("#chamado"), fecha = () => bootstrap.Modal.getInstance(modal).hide();
    fotosVistas = KX.campoFotos($("#chamado-fotos"), (lista, tirada, lugar) => {
      KX.atualizaTela();
      if (!tirada) return;
      KX.recado("Foto tirada do chamado.", () => {
        fotosVistas.devolve(lista, tirada, lugar);
        KX.atualizaTela();
        KX.recado("A foto voltou para o chamado.");
      });
    });
    /* o card fecha primeiro, para dar para ver o cartão mudando de coluna */
    $("#chamado-acao").addEventListener("click", () => { if (!depois) { depois = visto; fecha(); } });
    modal.addEventListener("hidden.bs.modal", () => {
      if (depois) move(depois);
      depois = null;
      if (document.activeElement === document.body) $(`.tela:not([hidden]) [data-chamado="${visto.id}"] .ch-abre`)?.focus({ preventScroll: true });
    });
  };

  /* --- novo chamado --- */
  /* primeira automação do SAC: sugere o assunto pelas palavras do texto */
  const sugere = (t) => Object.keys(KX.assuntos).find((k) => KX.assuntos[k].palavras.some((p) => KX.semAcento(t).includes(KX.semAcento(p))));

  KX.ligaNovoChamado = () => {
    const modal = $("#novo-chamado"), form = $("#form-chamado"), texto = $("#ch-texto");
    /* se o chamado abriu enquanto a foto ainda carregava, ela aparece nele assim que ficar pronta */
    const fotos = KX.campoFotos($("#ch-fotos"), (lista) => { if (KX.chamados.some((x) => x.fotos === lista)) KX.atualizaTela(); });
    let escolheu = false;
    const limpa = () => {
      $("#ch-cliente").innerHTML = KX.clientes.map((c) => `<option value="${c.id}">${esc(c.nome)}, ${esc(c.unidade)}</option>`).join("");
      form.reset(); escolheu = false; texto.classList.remove("is-invalid"); $("#ch-dica").textContent = "";
      fotos.mostra([]);
      $("#ch-assuntos").innerHTML = KX.escolhas("assunto", Object.entries(KX.assuntos), "garantia");
      $("#ch-canais").innerHTML = KX.escolhas("canal", ["email", "telefone", "whatsapp"].map((k) => [k, KX.canais[k]]), "email");
    };
    modal.addEventListener("show.bs.modal", limpa);
    modal.addEventListener("shown.bs.modal", () => texto.focus());
    form.addEventListener("change", (e) => { if (e.target.name === "assunto") { escolheu = true; $("#ch-dica").textContent = ""; } });
    texto.addEventListener("input", () => {
      if (texto.value.trim()) texto.classList.remove("is-invalid");
      const s = sugere(texto.value);
      if (escolheu) return;
      if (!s) { $("#ch-dica").textContent = ""; return; }
      $(`#assunto-${s}`).checked = true;
      $("#ch-dica").textContent = "sugerido pelo texto";
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!modal.classList.contains("show")) return; // segundo clique com a janela já fechando
      if (!texto.value.trim()) { texto.classList.add("is-invalid"); texto.focus(); return; }
      const f = new FormData(form);
      const novo = { id: "c" + seq++, texto: texto.value.trim(), cliente: +$("#ch-cliente").value,
        assunto: f.get("assunto"), canal: f.get("canal"), etapa: "novo", aberto: 0, prazo: KX.assuntos[f.get("assunto")].prazo, fotos: fotos.lista };
      bootstrap.Modal.getOrCreateInstance(modal).hide();
      assunto = "todos";
      const guarda = () => KX.chamados.push(novo);
      if (el && !el.hidden) comMovimento(guarda);
      else { guarda(); KX.atualizaTela(); }
      KX.recado("Chamado aberto neste exemplo. Ele some ao recarregar a página.");
    });
  };

  KX.telaSac = {
    titulo: "SAC",
    monta(tela) {
      el = tela;
      el.innerHTML = `
        <div class="abertura painel abertura-sac"><div><h1 id="t-sac">SAC</h1><p class="resumo contagem" aria-live="polite"></p></div>
          <div class="segmento f-assunto" role="group" aria-label="Assunto"></div>
          <button type="button" class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#novo-chamado">${ic("plus-lg")}Novo chamado</button></div>
        <div class="etapas"></div>`;
      el.addEventListener("click", (ev) => {
        const b = ev.target.closest("[data-assunto],[data-mover]");
        if (!b) return;
        if (b.dataset.assunto) { comMovimento(() => { assunto = b.dataset.assunto; }); return; }
        move(KX.chamados.find((c) => c.id === b.dataset.mover));
      });
    },
    atualiza: quadro,
  };
})();
