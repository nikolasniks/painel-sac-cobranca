"use strict";
(() => {
  const { $, ic, reais, plural, esc, pinta } = KX;
  let el, atual = KX.avisos[0];

  const naEtapa = (a) => KX.emAberto().filter((c) => KX.avisoAtual(c) === a);

  const GRUPOS = [["Antes do vencimento", (d) => d < 0], ["No dia", (d) => d === 0], ["Depois do vencimento", (d) => d > 0]];

  function regua() {
    const r = KX.regras.repete;
    pinta($(".regua", el), GRUPOS.map(([nome, cabe]) => {
      const l = KX.avisos.filter((a) => cabe(a.dias));
      return `<h2 class="regua-grupo">${nome}</h2><ol>${l.map((a) => `<li class="${a.ligado ? "" : "desligado"}">
        <button type="button" class="passo" data-k="p-${a.id}" data-passo="${a.id}" aria-pressed="${a === atual}"><i></i>
          <span class="passo-nome">${a.nome}<small class="passo-dia">${KX.quando(a.dias)}, ${KX.canais[a.canal].nome}</small></span>
          <span class="passo-qtd">${a.ligado ? plural(naEtapa(a).length, "cliente", "clientes") : "Desligado"}</span></button></li>`).join("")}</ol>`;
    }).join("") + `<div class="repete"><span class="passo-nome">Repetir até pagar<small>${KX.avisosLigados().some((a) => a.dias > 0) ? "Depois do último aviso" : "Ligue um aviso depois do vencimento"}</small></span>
      ${passador("repete", "dias entre as repetições", r ? `${r === 1 ? "Todo dia" : `A cada ${r} dias`}` : "Não repete", r > 0, r < 15)}</div>`);
  }

  /* cada aviso fica entre o anterior e o seguinte, e não muda de lado: o do dia é sempre no dia */
  const limites = (a) => {
    const i = KX.avisos.indexOf(a);
    if (!a.dias) return [0, 0];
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
    pinta($(".editor-topo", el), `<h2>${a.nome}</h2>
      <div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" id="ligado" data-k="ligado" ${a.ligado ? "checked" : ""}>
        <label for="ligado">Ligado</label></div>`);
    pinta($(".formulario", el), `
      <div class="ajustes">
        <div><span class="form-label">Quando sai</span>${passador("dias", "dias", KX.quando(a.dias), a.dias > min, a.dias < max)}</div>
        <div><span class="form-label">Por onde</span>
          <div class="segmento" role="group" aria-label="Canal do aviso">${["whatsapp", "email", "sms"].map((k) =>
            `<button type="button" data-k="cn-${k}" data-canal="${k}" aria-pressed="${a.canal === k}">${KX.canais[k].nome}</button>`).join("")}</div></div>
      </div>
      <label class="form-label" for="texto-aviso">Mensagem</label>
      <textarea class="form-control" id="texto-aviso" data-k="texto" rows="6" maxlength="400">${esc(a.texto)}</textarea>
      <div class="variaveis"><span>Inserir</span>${[["nome", "nome"], ["valor", "valor"], ["vencimento", "vencimento"], ["atualizado", "valor com juros"]].map(([v, t]) =>
        `<button type="button" data-k="v-${v}" data-variavel="${v}">${t}</button>`).join("")}</div>`);
  }

  function previa() {
    /* o exemplo mostra a mensagem como ela sai no dia do envio */
    const c = { ...(naEtapa(atual)[0] || KX.clientes[0]), venc: -atual.dias, pago: false };
    pinta($(".previa", el), `
      <h3 class="form-label">Como o cliente recebe</h3>
      <p class="balao">${esc(KX.mensagem(atual, c)) || "Escreva a mensagem para ver o exemplo."}</p>
      <p class="nota">Exemplo com ${esc(c.nome)}, no dia em que o aviso sai.</p>`);
  }

  function encargos() {
    const r = KX.regras, pct = (n) => `${n.toLocaleString("pt-BR")}%`;
    const c = KX.clientes[0], e = KX.encargos({ ...c, venc: -30, pago: false });
    pinta($(".encargos-corpo", el), `
      <div class="encargo"><span>Multa por atraso</span>${passador("multa", "multa", pct(r.multa), r.multa > 0, r.multa < 10)}</div>
      <div class="encargo"><span>Juros ao mês</span>${passador("juros", "juros", pct(r.juros), r.juros > 0, r.juros < 10)}</div>
      <p class="nota">Uma parcela de ${reais(c.valor)} com 30 dias de atraso vai para <strong>${reais(e.total)}</strong>.</p>`);
  }

  const tudo = () => { regua(); editor(); previa(); encargos(); };

  KX.telaAvisos = {
    titulo: "Avisos",
    monta(tela) {
      el = tela;
      el.innerHTML = `
        <div class="abertura"><div><h1 id="t-avisos">Avisos</h1><p class="resumo">Neste exemplo, as mudanças valem até recarregar a página</p></div></div>
        <div class="grade-avisos">
          <section class="painel g-regua"><div class="regua"></div></section>
          <section class="painel editor"><div class="cabeca editor-topo"></div>
            <div class="editor-corpo"><div class="formulario"></div><div class="previa"></div></div></section>
          <section class="painel encargos"><div class="cabeca"><h2>Multa e juros</h2></div><div class="encargos-corpo"></div></section>
        </div>`;
      el.addEventListener("click", (ev) => {
        const b = ev.target.closest("button");
        if (!b) return;
        const d = b.dataset;
        if (d.passo) {
          atual = KX.avisos.find((a) => a.id === d.passo);
          regua(); editor(); previa();
          /* em tela estreita o editor fica abaixo da lista: leva até ele */
          if (innerWidth < 900) $(".editor", el).scrollIntoView({ block: "start", behavior: KX.calmo() ? "auto" : "smooth" });
        } else if (d.ajuste) {
          if (d.ajuste === "dias") atual.dias += +d.passoValor;
          else KX.regras[d.ajuste] += +d.passoValor * (d.ajuste === "repete" ? 1 : .5);
          tudo();
        } else if (d.canal) { atual.canal = d.canal; regua(); editor(); previa(); }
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
