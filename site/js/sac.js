"use strict";
(() => {
  const { $, ic, plural, esc, pinta } = KX;
  let el, assunto = "todos", etapa = "abertos", seq = KX.chamados.length;

  KX.prazo = (x) => {
    if (x.etapa === "resolvido") return `<span class="resumo">Resolvido</span>`;
    if (x.prazo < 0) return `<span class="selo selo-vencido">Atrasado ${plural(-x.prazo, "dia", "dias")}</span>`;
    return x.prazo === 0 ? `<span class="selo selo-avencer">Até hoje</span>` : `<span class="resumo text-nowrap">Até ${KX.diaMes(x.prazo)}</span>`;
  };

  const naGuia = (g) => KX.etapas.filter((e) => (g === "abertos" ? e.id !== "resolvido" : e.id === g));

  function lista() {
    const base = KX.chamados.filter((x) => assunto === "todos" || x.assunto === assunto);
    const da = (e) => base.filter((x) => x.etapa === e.id).sort((a, b) => a.prazo - b.prazo);
    const abertos = KX.chamados.filter((x) => x.etapa !== "resolvido"), atrasados = abertos.filter((x) => x.prazo < 0).length;
    $(".contagem", el).textContent = `${plural(abertos.length, "aberto", "abertos")}, ${plural(atrasados, "atrasado", "atrasados")}`;
    pinta($(".f-etapa", el), [["abertos", "Abertos"], ["resolvido", "Resolvidos"]].map(([id, nome]) =>
      `<button type="button" data-k="e-${id}" data-etapa="${id}" aria-pressed="${etapa === id}">${nome}<span>${naGuia(id).reduce((n, e) => n + da(e).length, 0)}</span></button>`).join(""));
    pinta($(".f-assunto", el), [["todos", { nome: "Todos" }], ...Object.entries(KX.assuntos)].map(([k, a]) =>
      `<button type="button" data-k="as-${k}" data-assunto="${k}" aria-pressed="${assunto === k}">${a.nome}</button>`).join(""));

    const grupos = naGuia(etapa).filter((e) => da(e).length);
    pinta($(".chamados", el), grupos.length ? `<table class="tabela t-sac">
      <thead><tr><th scope="col" class="t-txt">Chamado</th><th scope="col" class="t-assunto">Assunto</th><th scope="col" class="t-canal">Chegou por</th>
        <th scope="col" class="t-prazo">Prazo</th><th scope="col" class="t-acao"><span class="visually-hidden">Ação</span></th></tr></thead>
      ${grupos.map((e) => `<tbody data-grupo="${e.id}">
        ${etapa === "abertos" ? `<tr class="t-grupo"><th colspan="5" scope="rowgroup">${e.nome}<span>${da(e).length}</span></th></tr>` : ""}
        ${da(e).map((x) => {
          const c = KX.clientes[x.cliente];
          return `<tr data-id="${x.id}"><td class="t-txt">${esc(x.texto)}<small>${esc(c.nome)}, ${KX.onde(c)}</small>
              <small class="so-celular">${KX.assuntos[x.assunto].nome}, chegou ${KX.por(x)}</small></td>
            <td class="t-assunto">${KX.assuntos[x.assunto].nome}</td><td class="t-canal">${KX.canais[x.canal].nome}</td>
            <td class="t-prazo">${KX.prazo(x)}</td>
            <td class="t-acao"><button type="button" class="btn btn-contorno" data-k="mv-${x.id}" data-mover="${x.id}" aria-label="${e.acao}: ${esc(x.texto)}">${e.acao}</button></td></tr>`;
        }).join("")}</tbody>`).join("")}</table>` : `<p class="vazio-txt">Nenhum chamado aqui.</p>`);
  }

  /* a linha desliza do lugar antigo para o novo */
  function comMovimento(muda) {
    const linhas = () => el.querySelectorAll("[data-id]");
    const antes = new Map([...linhas()].map((n) => [n.dataset.id, n.getBoundingClientRect().y]));
    muda(); lista(); KX.contaAbas();
    if (KX.calmo()) return;
    const jeito = { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" };
    for (const n of linhas()) {
      const y = antes.get(n.dataset.id), dif = y - n.getBoundingClientRect().y;
      if (y === undefined) n.animate([{ opacity: 0 }, { opacity: 1 }], jeito);
      else if (dif) n.animate([{ transform: `translateY(${dif}px)` }, { transform: "none" }], jeito);
    }
  }

  /* --- novo chamado --- */
  const escolhas = (nome, itens, marcado) => itens.map(([k, v]) =>
    `<input type="radio" class="btn-check" name="${nome}" id="${nome}-${k}" value="${k}" ${k === marcado ? "checked" : ""}><label for="${nome}-${k}">${v.nome}</label>`).join("");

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
      assunto = "todos"; etapa = "abertos";
      comMovimento(() => KX.chamados.push(novo));
      KX.recado("Chamado aberto neste exemplo. Ele some ao recarregar a página.");
    });
  };

  KX.telaSac = {
    titulo: "SAC",
    monta(tela) {
      el = tela;
      el.innerHTML = `
        <div class="abertura"><div><h1 id="t-sac">SAC</h1><p class="resumo contagem" aria-live="polite"></p></div>
          <button type="button" class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#novo-chamado">${ic("plus-lg")}Novo chamado</button></div>
        <div class="painel">
          <div class="guias f-etapa" role="group" aria-label="Etapa"></div>
          <div class="filtros"><div class="segmento f-assunto" role="group" aria-label="Assunto"></div></div>
          <div class="chamados"></div>
        </div>`;
      el.addEventListener("click", (ev) => {
        const b = ev.target.closest("[data-assunto],[data-etapa],[data-mover]");
        if (!b) return;
        if (b.dataset.assunto) { assunto = b.dataset.assunto; lista(); return; }
        if (b.dataset.etapa) { etapa = b.dataset.etapa; lista(); return; }
        const x = KX.chamados.find((c) => c.id === b.dataset.mover);
        const prox = { novo: "andamento", andamento: "resolvido", resolvido: "andamento" }[x.etapa];
        comMovimento(() => { x.etapa = prox; });
        KX.recado(`"${x.texto}" foi para ${KX.etapas.find((e) => e.id === prox).nome.toLowerCase()}.`);
      });
    },
    atualiza: lista,
  };
})();
