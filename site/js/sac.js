"use strict";
(() => {
  const { $, ic, plural, esc, pinta } = KX;
  let el, assunto = "todos", seq = KX.chamados.length;

  KX.prazo = (x) => {
    if (x.etapa === "resolvido") return `<span class="prazo">${ic("check-circle")}Resolvido</span>`;
    if (x.prazo < 0) return `<span class="prazo atrasado">${ic("exclamation-circle")}Atrasado ${plural(-x.prazo, "dia", "dias")}</span>`;
    return `<span class="prazo${x.prazo === 0 ? " perto" : ""}">${ic("clock")}${x.prazo === 0 ? "Até hoje" : `Até ${KX.diaMes(x.prazo)}`}</span>`;
  };

  function quadro() {
    const abertos = KX.chamados.filter((x) => x.etapa !== "resolvido");
    $(".resumo", el).textContent = `${plural(abertos.length, "chamado aberto", "chamados abertos")}, ${plural(abertos.filter((x) => x.prazo < 0).length, "atrasado", "atrasados")}.`;
    pinta($(".f-assunto", el), [["todos", { nome: "Todos" }], ...Object.entries(KX.assuntos)].map(([k, a]) =>
      `<button type="button" data-k="as-${k}" data-assunto="${k}" aria-pressed="${assunto === k}">${a.nome}</button>`).join(""));

    pinta($(".quadro", el), KX.etapas.map((e) => {
      const l = KX.chamados.filter((x) => x.etapa === e.id && (assunto === "todos" || x.assunto === assunto)).sort((a, b) => a.prazo - b.prazo);
      return `<section class="cartao etapa" aria-label="${e.nome}"><div class="cabeca"><h2>${e.nome}</h2><span class="conta">${l.length}</span></div>
        <ul>${l.map((x) => `<li class="chamado" data-id="${x.id}">
          <p class="ch-texto">${esc(x.texto)}</p>
          <p class="ch-quem">${esc(KX.clientes[x.cliente].nome)}<small>${esc(KX.clientes[x.cliente].local)}, ${esc(KX.clientes[x.cliente].unidade)}</small></p>
          <p class="ch-sinais"><span>${ic(KX.assuntos[x.assunto].icone)}${KX.assuntos[x.assunto].nome}</span><span>${ic(KX.canais[x.canal].icone)}${KX.canais[x.canal].nome}</span></p>
          <div class="ch-pe">${KX.prazo(x)}
            <button type="button" class="btn btn-outline-light btn-sm" data-k="mv-${x.id}" data-mover="${x.id}" aria-label="${e.acao}: ${esc(x.texto)}">${e.acao}${ic(e.icone)}</button></div>
        </li>`).join("")}</ul>${l.length ? "" : `<p class="vazio-txt">Nada aqui.</p>`}</section>`;
    }).join(""));
  }

  /* o cartão desliza da coluna antiga para a nova */
  function comMovimento(muda) {
    const antes = new Map([...el.querySelectorAll(".chamado")].map((n) => [n.dataset.id, n.getBoundingClientRect()]));
    muda(); quadro();
    if (KX.calmo()) return;
    for (const n of el.querySelectorAll(".chamado")) {
      const a = antes.get(n.dataset.id), b = n.getBoundingClientRect();
      if (!a) n.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
      else if (a.x !== b.x || a.y !== b.y) n.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
  }

  /* --- novo chamado --- */
  const escolhas = (nome, itens, marcado) => itens.map(([k, v]) =>
    `<input type="radio" class="btn-check" name="${nome}" id="${nome}-${k}" value="${k}" ${k === marcado ? "checked" : ""}><label for="${nome}-${k}">${ic(v.icone)}${v.nome}</label>`).join("");

  /* primeira automação do SAC: sugere o assunto pelas palavras do texto */
  const sugere = (t) => Object.keys(KX.assuntos).find((k) => KX.assuntos[k].palavras.some((p) => KX.semAcento(t).includes(KX.semAcento(p))));

  KX.ligaNovoChamado = () => {
    const modal = $("#novo-chamado"), form = $("#form-chamado"), texto = $("#ch-texto");
    let escolheu = false;
    $("#ch-cliente").innerHTML = KX.clientes.map((c) => `<option value="${c.id}">${esc(c.nome)}, ${esc(c.unidade)}</option>`).join("");
    const limpa = () => {
      form.reset(); escolheu = false; texto.classList.remove("is-invalid"); $("#ch-dica").textContent = "";
      $("#ch-assuntos").innerHTML = escolhas("assunto", Object.entries(KX.assuntos), "garantia");
      $("#ch-canais").innerHTML = escolhas("canal", ["email", "telefone", "whatsapp"].map((k) => [k, KX.canais[k]]), "email");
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
      if (!texto.value.trim()) { texto.classList.add("is-invalid"); texto.focus(); return; }
      const f = new FormData(form);
      const novo = { id: "c" + seq++, texto: texto.value.trim(), cliente: +$("#ch-cliente").value,
        assunto: f.get("assunto"), canal: f.get("canal"), etapa: "novo", aberto: 0, prazo: 3 };
      bootstrap.Modal.getOrCreateInstance(modal).hide();
      assunto = "todos";
      comMovimento(() => KX.chamados.push(novo));
      KX.recado("Chamado aberto neste exemplo. Ele some ao recarregar a página.");
    });
  };

  KX.telaSac = {
    titulo: "SAC",
    monta(tela) {
      el = tela;
      el.innerHTML = `
        <div class="abertura com-botao"><div><h1 id="t-sac">Atendimento</h1><p class="resumo" aria-live="polite"></p></div>
          <button type="button" class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#novo-chamado">${ic("plus-lg")}Novo chamado</button></div>
        <div class="filtros"><div class="segmento f-assunto" role="group" aria-label="Assunto"></div></div>
        <div class="quadro"></div>`;
      el.addEventListener("click", (ev) => {
        const b = ev.target.closest("[data-assunto],[data-mover]");
        if (!b) return;
        if (b.dataset.assunto) { comMovimento(() => { assunto = b.dataset.assunto; }); return; }
        const x = KX.chamados.find((c) => c.id === b.dataset.mover);
        const prox = { novo: "andamento", andamento: "resolvido", resolvido: "andamento" }[x.etapa];
        comMovimento(() => { x.etapa = prox; });
      });
    },
    atualiza: quadro,
  };
})();
