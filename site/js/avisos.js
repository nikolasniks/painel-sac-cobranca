"use strict";
(() => {
  const { $, ic, reais, plural, esc, pinta } = KX;
  let el, atual = KX.avisos[0];

  const naEtapa = (a) => KX.emAberto().filter((c) => KX.avisoAtual(c) === a);

  function regua() {
    pinta($(".regua", el), KX.avisos.map((a, i) => {
      const n = naEtapa(a).length;
      return `<li class="${a.ligado ? "" : "desligado"}"><button type="button" class="passo" data-k="p-${a.id}" data-passo="${a.id}" aria-pressed="${a === atual}">
        <span class="passo-num">${i + 1}</span>
        <span class="passo-nome">${a.nome}</span>
        <span class="passo-dia">${KX.quando(a.dias)}</span>
        <span class="passo-qtd">${a.ligado ? plural(n, "cliente", "clientes") : "Desligado"}</span></button></li>`;
    }).join(""));
  }

  /* cada aviso fica sempre entre o anterior e o seguinte */
  const limites = (a) => {
    const i = KX.avisos.indexOf(a);
    return [i ? KX.avisos[i - 1].dias + 1 : -30, i < KX.avisos.length - 1 ? KX.avisos[i + 1].dias - 1 : 120];
  };

  const passador = (id, rotulo, texto, menos, mais) => `
    <div class="passador" role="group" aria-label="${rotulo}">
      <button type="button" data-k="${id}-" data-ajuste="${id}" data-passo-valor="-1" aria-label="Diminuir ${rotulo}" ${menos ? "" : "disabled"}>${ic("dash-lg")}</button>
      <output aria-live="polite">${texto}</output>
      <button type="button" data-k="${id}+" data-ajuste="${id}" data-passo-valor="1" aria-label="Aumentar ${rotulo}" ${mais ? "" : "disabled"}>${ic("plus-lg")}</button>
    </div>`;

  function editor() {
    const a = atual, [min, max] = limites(a);
    pinta($(".editor", el), `
      <div class="cabeca"><h2>${a.nome}</h2>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" id="ligado" data-k="ligado" ${a.ligado ? "checked" : ""}>
          <label class="form-check-label" for="ligado">Ligado</label></div></div>
      <div class="ajustes">
        <div><span class="form-label">Quando sai</span>${passador("dias", "dias", KX.quando(a.dias), a.dias > min, a.dias < max)}</div>
        <div><span class="form-label">Por onde</span>
          <div class="segmento" role="group" aria-label="Canal do aviso">${["whatsapp", "email", "sms"].map((k) =>
            `<button type="button" data-k="cn-${k}" data-canal="${k}" aria-pressed="${a.canal === k}">${KX.canais[k].nome}</button>`).join("")}</div></div>
      </div>
      <label class="form-label" for="texto-aviso">Mensagem</label>
      <textarea class="form-control" id="texto-aviso" data-k="texto" rows="4" maxlength="400">${esc(a.texto)}</textarea>
      <div class="variaveis"><span>Inserir:</span>${[["nome", "nome"], ["valor", "valor"], ["vencimento", "vencimento"], ["atualizado", "valor com juros"]].map(([v, t]) =>
        `<button type="button" data-k="v-${v}" data-variavel="${v}">${t}</button>`).join("")}</div>`);
  }

  function previa() {
    const c = naEtapa(atual)[0] || KX.clientes[0];
    pinta($(".previa", el), `
      <h2>Como o cliente recebe</h2>
      <div class="aparelho"><p class="aparelho-topo">${ic(KX.canais[atual.canal].icone)}${KX.canais[atual.canal].nome}</p>
        <p class="balao">${esc(KX.mensagem(atual, c)) || "Escreva a mensagem ao lado."}</p></div>
      <p class="nota">Exemplo com ${esc(c.nome)}, parcela de ${KX.diaMes(c.venc)}.</p>`);
  }

  function encargos() {
    const r = KX.regras, pct = (n) => `${n.toLocaleString("pt-BR")}%`;
    const c = KX.clientes[0], e = KX.encargos({ ...c, venc: -30, pago: false });
    pinta($(".encargos", el), `
      <h2>Multa e juros</h2>
      <div class="ajustes">
        <div><span class="form-label">Multa por atraso</span>${passador("multa", "multa", pct(r.multa), r.multa > 0, r.multa < 10)}</div>
        <div><span class="form-label">Juros ao mês</span>${passador("juros", "juros", pct(r.juros), r.juros > 0, r.juros < 10)}</div>
      </div>
      <p class="nota">Uma parcela de ${reais(c.valor)} com 30 dias de atraso vai para <strong>${reais(e.total)}</strong>.</p>`);
  }

  const tudo = () => { regua(); editor(); previa(); encargos(); };

  KX.telaAvisos = {
    titulo: "Avisos",
    monta(tela) {
      el = tela;
      el.innerHTML = `
        <div class="abertura"><h1 id="t-avisos">Régua de avisos</h1>
          <p class="resumo">Do lembrete ao último aviso. Toque em uma etapa para ajustar. As mudanças valem até recarregar a página.</p></div>
        <ol class="regua"></ol>
        <div class="grade-avisos">
          <article class="cartao editor"></article>
          <article class="cartao previa"></article>
          <article class="cartao encargos"></article>
        </div>`;
      el.addEventListener("click", (ev) => {
        const b = ev.target.closest("button");
        if (!b) return;
        const d = b.dataset;
        if (d.passo) {
          atual = KX.avisos.find((a) => a.id === d.passo);
          regua(); editor(); previa();
          $(`[data-passo="${atual.id}"]`, el).scrollIntoView({ inline: "center", block: "nearest", behavior: KX.calmo() ? "auto" : "smooth" });
        } else if (d.ajuste) {
          if (d.ajuste === "dias") atual.dias += +d.passoValor;
          else KX.regras[d.ajuste] += +d.passoValor * .5;
          tudo();
        } else if (d.canal) { atual.canal = d.canal; editor(); previa(); }
        else if (d.variavel) {
          const t = $("#texto-aviso", el), v = `{${d.variavel}}`;
          if (t.value.length - (t.selectionEnd - t.selectionStart) + v.length > t.maxLength) { KX.recado("A mensagem chegou ao limite de 400 letras."); return; }
          t.setRangeText(v, t.selectionStart, t.selectionEnd, "end");
          atual.texto = t.value; t.focus(); previa();
        }
      });
      el.addEventListener("input", (ev) => {
        if (ev.target.id === "texto-aviso") { atual.texto = ev.target.value; previa(); }
        if (ev.target.id === "ligado") { atual.ligado = ev.target.checked; regua(); previa(); }
      });
    },
    atualiza: tudo,
  };
})();
