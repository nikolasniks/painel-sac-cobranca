/* Configurações: o que vale para o painel inteiro. */
"use strict";
(() => {
  const { $, ic, plural, pinta, canto, passador } = KX;
  let el;

  const DIAS = [[1, "Seg", "segunda"], [2, "Ter", "terça"], [3, "Qua", "quarta"], [4, "Qui", "quinta"], [5, "Sex", "sexta"], [6, "Sáb", "sábado"], [0, "Dom", "domingo"]];
  const CONEXOES = [
    ["ASAAS", "Cobranças", "wallet2"], ["Obra Prima", "Base de dados", "building"], ["Google Drive", "Base de dados", "cloud"],
    ["WhatsApp", "Envio dos avisos", "whatsapp"], ["E-mail", "Envio dos avisos", "envelope"], ["SMS", "Envio dos avisos", "chat-left-text"],
  ];

  function quando() {
    const nomes = DIAS.filter(([d]) => KX.bot.dias.includes(d)).map(([, , nome]) => nome), junto = nomes.join();
    const dias = nomes.length === 7 ? "todos os dias" : junto === "segunda,terça,quarta,quinta,sexta" ? "de segunda a sexta"
      : junto === "segunda,terça,quarta,quinta,sexta,sábado" ? "de segunda a sábado" : new Intl.ListFormat("pt-BR").format(nomes);
    return `${dias[0].toUpperCase()}${dias.slice(1)}, das ${KX.bot.das}h às ${KX.bot.ate}h${KX.bot.semFeriado ? ", menos em feriados" : ""}.`;
  }
  function proximoFeriado() {
    let n = 0;
    while (!KX.feriado(n)) n++;
    return n ? `O próximo é ${KX.diaMes(n)}, ${KX.feriado(n)}.` : `Hoje é ${KX.feriado(0)}.`;
  }

  function bot() {
    const b = KX.bot;
    $("#cfg-bot", el).checked = !b.pausado;
    $('label[for="cfg-bot"]', el).textContent = b.pausado ? "Pausado" : "Ligado";
    pinta($(".g-bot .ajuste-corpo", el), `
      <div class="campo"><span class="form-label" id="cfg-dias">Dias de envio</span>
        <div class="dias" role="group" aria-labelledby="cfg-dias">${DIAS.map(([d, curto, nome]) =>
          `<button type="button" data-k="dia-${d}" data-dia="${d}" aria-pressed="${b.dias.includes(d)}" aria-label="${nome}">${curto}</button>`).join("")}</div></div>
      <div class="encargo"><span><label for="cfg-feriados">Parar nos feriados</label></span>
        <div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" id="cfg-feriados" data-k="feriados" ${b.semFeriado ? "checked" : ""}></div></div>
      <div class="encargo"><span>Começa às</span>${passador("das", "hora de começar", `${b.das}h`, b.das > 6, b.das < b.ate - 1)}</div>
      <div class="encargo"><span>Termina às</span>${passador("ate", "hora de terminar", `${b.ate}h`, b.ate > b.das + 1, b.ate < 22)}</div>
      <p class="nota">${b.pausado ? "O bot está pausado para todos: nenhum aviso sai." : `${quando()}${b.semFeriado ? ` ${proximoFeriado()}` : ""}`}</p>
      ${b.pausado || (b.dias.length === 7 && !b.semFeriado) ? "" : `<p class="nota">Se um aviso de antes do vencimento cair em dia sem envio, ele é adiantado. Os outros saem no próximo dia de envio.</p>`}`);
  }

  function prazos() {
    pinta($(".g-prazos .ajuste-corpo", el), `${Object.entries(KX.assuntos).map(([k, a]) =>
      `<div class="encargo"><span>${ic(a.icone)}${a.nome}</span>${passador(`prazo-${k}`, `prazo de ${a.nome}`, plural(a.prazo, "dia", "dias"), a.prazo > 1, a.prazo < 30)}</div>`).join("")}
      <p class="nota">Vale para os chamados novos. Os que já estão abertos continuam com o prazo que têm.</p>`);
  }

  const MODOS = [["light", "Claro", "sun"], ["dark", "Escuro", "moon"]];
  function aparencia() {
    pinta($(".g-aparencia .segmento", el), MODOS.map(([id, nome, icone]) =>
      `<button type="button" data-k="modo-${id}" data-modo="${id}" aria-pressed="${KX.modo.atual() === id}">${ic(icone)}${nome}</button>`).join(""));
  }

  function tudo() {
    bot(); prazos(); aparencia();
    pinta($(".g-encargos .encargos-corpo", el), KX.encargosHtml());
  }

  KX.telaAjustes = {
    titulo: "Configurações",
    monta(tela) {
      el = tela;
      const widget = (classe, icone, nome, corpo, extra = "") =>
        `<section class="painel ${classe}"><div class="cabeca">${canto(icone)}<h2>${nome}</h2>${extra}</div>${corpo}</section>`;
      el.innerHTML = `
        <div class="abertura painel"><div><h1 id="t-configuracoes">Configurações</h1><p class="resumo">Exemplo: as mudanças somem ao recarregar</p></div>
          <button type="button" class="btn btn-contorno" data-sair>Sair</button></div>
        <div class="ajustes">
          ${widget("g-bot", "robot", "Bot de avisos", `<div class="ajuste-corpo"></div>`,
            `<div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" id="cfg-bot"><label for="cfg-bot"></label></div>`)}
          <div class="coluna">
            ${widget("g-aparencia", "circle-half", "Aparência", "", `<div class="segmento" role="group" aria-label="Aparência"></div>`)}
            ${widget("encargos g-encargos", "percent", "Multa e juros", `<div class="encargos-corpo"></div>`)}
          </div>
          ${widget("g-prazos", "headset", "Prazo para resolver chamados", `<div class="ajuste-corpo"></div>`)}
          ${widget("g-conexoes", "plug", "Conexões", `<div class="ajuste-corpo"><ul class="conexoes">${CONEXOES.map(([nome, uso, icone]) =>
            `<li>${ic(icone)}<span>${nome}<small>${uso}</small></span><em>Não conectado</em></li>`).join("")}</ul>
            <p class="nota">As conexões serão ligadas quando o painel estiver no servidor local.</p></div>`)}
        </div>`;
      el.addEventListener("click", (ev) => {
        if (ev.target.closest("[data-sair]")) { KX.sair(); return; }
        const d = ev.target.closest("button")?.dataset;
        if (!d) return;
        if (d.modo) { KX.modo.troca(d.modo, aparencia); return; }
        if (d.dia) {
          const n = +d.dia, tem = KX.bot.dias.includes(n);
          if (tem && KX.bot.dias.length === 1) { KX.recado("Escolha pelo menos um dia. Para parar tudo, pause o bot."); return; }
          KX.bot.dias = tem ? KX.bot.dias.filter((x) => x !== n) : [...KX.bot.dias, n];
        } else if (d.ajuste) {
          const n = +d.passoValor;
          if (d.ajuste.startsWith("prazo-")) KX.assuntos[d.ajuste.slice(6)].prazo += n;
          else if (d.ajuste in KX.regras) KX.regras[d.ajuste] += n * .5;
          else KX.bot[d.ajuste] += n;
        } else return;
        tudo(); KX.contaAbas();
      });
      el.addEventListener("input", (ev) => {
        if (ev.target.id === "cfg-bot") KX.bot.pausado = !ev.target.checked;
        else if (ev.target.id === "cfg-feriados") KX.bot.semFeriado = ev.target.checked;
        else return;
        bot(); KX.contaAbas();
      });
    },
    atualiza: tudo,
  };
})();
