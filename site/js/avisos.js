/* Montador do fluxo do bot: um fluxo padrão e, para quem precisar, um fluxo próprio por cliente. */
"use strict";
(() => {
  const { $, ic, reais, plural, esc, pinta, canto, passador } = KX;
  const MIN = -30, MAX = 120;
  let el, quem = null, sel = "pre", seq = 1;

  const FAIXAS = [
    ["antes", "Antes do vencimento", (d) => d < 0, MIN, -1],
    ["hoje", "No dia do vencimento", (d) => d === 0, 0, 0],
    ["depois", "Depois do vencimento", (d) => d > 0, 1, MAX],
  ];
  const TEXTOS = {
    antes: "{nome}, sua parcela de {valor} vence em {vencimento}. Boleto ou Pix: {boleto}",
    hoje: "{nome}, o vencimento da sua parcela de {valor} é {vencimento}. Boleto ou Pix: {boleto}",
    depois: "{nome}, a parcela de {vencimento} continua em aberto. O valor hoje é {atualizado}. Boleto ou Pix: {boleto}",
  };
  const VARIAVEIS = [["nome", "nome"], ["valor", "valor"], ["vencimento", "vencimento"], ["atualizado", "valor com juros"], ["boleto", "boleto ou Pix"]];
  const VEZES = 30; // o maior limite de repetições
  const CANAIS = ["whatsapp", "email", "sms"];
  const RESPOSTAS = { para: "Abre chamado e para os avisos", segue: "Abre chamado e segue avisando" };

  const fluxo = () => KX.fluxoDe(quem);
  const aviso = () => fluxo().avisos.find((a) => a.id === sel);
  /* a mensagem que está no editor: a do aviso escolhido ou a das repetições */
  const texto = () => (aviso() || { texto: fluxo().textoRepete }).texto;
  const escreve = (t) => mexe((f) => { const a = aviso(); if (a) a.texto = t; else f.textoRepete = t; });
  const primeiro = (c) => c.nome.split(" ")[0];
  const comProprio = () => KX.clientes.filter((c) => c.fluxo);

  /* toda mudança passa por aqui: se o cliente ainda segue o padrão, ganha uma cópia só dele */
  function mexe(muda) {
    KX.semDesfazer();
    if (quem && !quem.fluxo) {
      quem.fluxo = KX.copiaFluxo(KX.padrao);
      KX.recado(`${quem.nome} agora tem um fluxo próprio.`);
    }
    muda(fluxo());
    fluxo().avisos.sort((a, b) => a.dias - b.dias);
    KX.contaAbas();
  }

  /* --- de quem é o fluxo --- */
  function cabeca() {
    const proprios = comProprio(), seguem = KX.clientes.filter((c) => !c.fluxo), prox = quem && KX.proximoEnvio(quem);
    const op = (c) => `<option value="${c.id}" ${c === quem ? "selected" : ""}>${esc(c.nome)}</option>`;
    const ligado = !(quem ? quem.pausado : KX.bot.pausado);
    const nota = !quem ? `${plural(seguem.length, "cliente segue", "clientes seguem")} este fluxo. ${plural(proprios.length, "tem", "têm")} um próprio.`
      : quem.pago ? "Parcela paga: o bot encerrou os avisos."
      : quem.fluxo ? `Fluxo próprio: o que você mudar aqui vale só para ${esc(primeiro(quem))}.`
      : `Segue o padrão. Se você mudar algo aqui, ${esc(primeiro(quem))} ganha um fluxo próprio.`;
    const parte = !quem || quem.pago ? "" : KX.bot.pausado ? "O bot está pausado para todos." : quem.pausado ? `O bot está pausado para ${esc(primeiro(quem))}.`
      : prox ? `Próximo aviso: ${prox.dias === -quem.venc ? "hoje" : KX.diaMes(quem.venc + prox.dias)}, ${esc(prox.nome)}.` : KX.noLimite(quem) ? `As repetições chegaram ao limite. Fale direto com ${esc(primeiro(quem))}.` : "Nenhum aviso previsto.";
    pinta($(".quem", el), `
      <div class="quem-campo"><label class="form-label" for="quem">Fluxo de</label>
        <select class="form-select" id="quem" data-k="quem"><option value="">Padrão, para todos</option>
          ${proprios.length ? `<optgroup label="Com fluxo próprio">${proprios.map(op).join("")}</optgroup>` : ""}
          <optgroup label="Seguem o padrão">${seguem.map(op).join("")}</optgroup></select></div>
      <div class="quem-nota"><p>${nota}</p>${parte ? `<p class="resumo">${parte}</p>` : ""}</div>
      ${quem?.fluxo ? `<button type="button" class="btn btn-contorno" data-k="padrao" data-padrao>Voltar ao padrão</button>` : ""}
      <div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" id="bot" data-k="bot" ${ligado ? "checked" : ""}>
        <label for="bot">Bot ${ligado ? "ligado" : "pausado"}</label></div>`);
  }

  /* --- blocos --- */
  const gente = (n) => `${n}<span class="visually-hidden"> ${n === 1 ? "cliente" : "clientes"} nesta etapa</span>${ic("people")}`;
  /* como o aviso está para o cliente escolhido; no padrão, quantos clientes estão nele */
  function estado(a) {
    if (!a.ligado) return ["desligado", "Desligado"];
    if (!quem) {
      const n = KX.emAberto().filter((c) => !c.fluxo && KX.avisoAtual(c) === a).length;
      return ["", n ? gente(n) : ""];
    }
    if (quem.pago) return ["", ""];
    const e = KX.envios(quem).find((x) => x.chave === a.id), dia = KX.diaMes(quem.venc + e.dias);
    if (KX.saiu(quem, e)) return ["feito", `<span class="visually-hidden">Enviado </span>${quem.enviados[a.id] ? "hoje" : dia}${ic("check-lg")}`];
    if (e.dias < -quem.venc) return ["", "Não saiu"];
    return [KX.proximoEnvio(quem)?.chave === a.id ? "proximo" : "", e.dias === -quem.venc ? "Sai hoje" : dia];
  }

  function bloco(a) {
    const [classe, texto] = estado(a);
    return `<div class="no no-aviso ${classe}" data-no="${a.id}"><button type="button" class="passo" data-k="p-${a.id}" data-passo="${a.id}" aria-pressed="${a.id === sel}">
        ${ic(KX.canais[a.canal].icone)}<span class="passo-nome">${esc(a.nome) || "Sem nome"}<small class="passo-dia">${KX.quando(a.dias).replace(" do vencimento", "")}<span class="visually-hidden">, ${KX.canais[a.canal].nome}</span></small></span>
        <span class="passo-qtd">${texto}</span></button><span class="pega" aria-hidden="true">${ic("grip-vertical")}</span>
        <button type="button" class="tira" data-k="t-${a.id}" data-tira="${a.id}" title="Tirar do fluxo" aria-label="Tirar ${esc(a.nome) || "aviso sem nome"} do fluxo">${ic("x-lg")}</button></div>`;
  }

  const vaga = (min, max) => (min > max ? `<span class="vaga cheia"></span>`
    : `<button type="button" class="vaga" data-k="vg${min}" data-vaga="${min},${max}" aria-label="Adicionar aviso ${min === max ? KX.quando(min).toLowerCase() : `entre ${KX.quando(min).toLowerCase()} e ${KX.quando(max).toLowerCase()}`}">${ic("plus-lg")}</button>`);

  function faixa([id, nome, cabe, min, max]) {
    const l = fluxo().avisos.filter((a) => cabe(a.dias)), f = fluxo();
    let h = id === "antes" ? `<div class="no ponta" data-no="inicio"><b>Cobrança criada</b><small>Boleto do ASAAS</small></div>` : "", de = min;
    if (id === "hoje") h += l.length ? bloco(l[0]) : vaga(0, 0);
    else {
      for (const a of l) { h += vaga(de, a.dias - 1) + bloco(a); de = a.dias + 1; }
      h += vaga(de, max);
    }
    if (id === "hoje") h += `<span class="espaco"></span><div class="no bot" data-no="bot">
        <p>${ic("robot")}O bot confere antes de cada aviso</p>
        <div class="saida"><b>Pagou</b><span>Encerra o fluxo</span></div>
        <button type="button" class="saida" data-k="p-resposta" data-passo="resposta" aria-pressed="${sel === "resposta"}"><b>Respondeu</b><span>${RESPOSTAS[f.resposta]}</span></button>
        <div class="saida" data-saida><b>Nada ainda</b><span>Segue para o próximo aviso</span></div>
        ${pausas() ? `<a class="saida" href="#configuracoes" data-k="pausas"><b>${pausas()}</b><span>Não envia: a data muda sozinha</span></a>` : ""}</div>`;
    if (id === "depois") {
      const vale = l.some((a) => a.ligado), n = quem ? 0 : KX.emAberto().filter((c) => !c.fluxo && KX.avisoAtual(c)?.id === "repete").length;
      h += `<div class="no repete ${f.repete && vale ? "" : "desligado"}" data-no="repete"><button type="button" class="passo" data-k="p-repete" data-passo="repete" aria-pressed="${sel === "repete"}">
        ${ic("arrow-repeat")}<span class="passo-nome">Repetir até pagar<small class="passo-dia">${vale ? textoRepete() + (f.repete ? `, até ${vezes(f)}` : "") : "Precisa de um aviso depois do vencimento"}</small></span>
        ${f.repete && vale ? `<span class="passo-qtd"><span class="visually-hidden">por ${KX.meios({ canais: f.repeteEm })}</span>${f.repeteEm.map((k) => ic(KX.canais[k].icone)).join("")}${n ? `<span class="gente">${gente(n)}</span>` : ""}</span>` : ""}</button></div>`;
    }
    return `<section class="faixa" data-faixa="${id}"><h3 data-k="h-${id}">${nome}</h3>${h}</section>`;
  }

  const vezes = (f) => plural(f.vezes, "vez", "vezes");
  /* "Domingos e feriados": os dias em que o bot não envia */
  function pausas() {
    const nomes = ["domingos", "segundas", "terças", "quartas", "quintas", "sextas", "sábados"].filter((_, d) => !KX.bot.dias.includes(d));
    const t = new Intl.ListFormat("pt-BR").format([...nomes, ...(KX.bot.semFeriado ? ["feriados"] : [])]);
    return t && t[0].toUpperCase() + t.slice(1);
  }
  const textoRepete = () => { const r = fluxo().repete; return r ? (r === 1 ? "Todo dia" : `A cada ${r} dias`) : "Não repete"; };

  function quadro(anima) {
    const faixas = $(".faixas", el), muda = () => { pinta(faixas, FAIXAS.map(faixa).join("")); fios(); };
    if (!anima) { muda(); return; }
    const linhas = $(".fios", el), velhas = linhas.cloneNode(true), eram = linhas.innerHTML;
    KX.comMovimento(faixas, "[data-no], button.vaga, h3", muda);
    if (linhas.innerHTML === eram) return;
    linhas.after(velhas);
    KX.some(velhas);
    KX.aparece(linhas, 420); // depois que os blocos chegam ao lugar
  }

  /* --- fios: ligam os blocos na ordem do fluxo --- */
  function fios() {
    const q = $(".quadro", el);
    if (!q.offsetWidth) return;
    /* a posição final do bloco, mesmo que ele ainda esteja deslizando até ela */
    const mede = (n) => {
      const w = n.offsetWidth, a = n.offsetHeight;
      let l = 0, t = 0;
      for (let x = n; x && x !== q; x = x.offsetParent) { l += x.offsetLeft; t += x.offsetTop; }
      return { l, t, r: l + w, b: t + a, x: l + w / 2, y: t + a / 2 };
    };
    /* caminho em ângulo reto com os cantos levemente arredondados */
    const traco = (p) => p.reduce((d, [x, y], i) => {
      if (!i) return `M${x} ${y}`;
      if (i === p.length - 1) return `${d}L${x} ${y}`;
      const canto = ([a, b]) => { const h = Math.hypot(a - x, b - y) || 1, k = Math.min(6, h / 2) / h; return `${x + (a - x) * k} ${y + (b - y) * k}`; };
      return `${d}L${canto(p[i - 1])}Q${x} ${y} ${canto(p[i + 1])}`;
    }, "");
    const nos = [...q.querySelectorAll("[data-no]")];
    let h = nos.slice(1).map((n, i) => {
      const ant = nos[i], a = mede(ant), b = mede(n), feito = n.matches(".feito") || (n.dataset.no === "bot" && ant.matches(".feito"));
      let p;
      if (b.l < a.r) p = [[a.x, a.b], [b.x, b.t]];
      else {
        const meio = b.l - (b.l - a.r) / 2, lado = n.closest(".faixa"), entra = [...lado.children].find((x) => x.matches(".vaga, [data-no]"));
        const sai = ant.nextElementSibling, saida = $("[data-saida]", ant);
        p = saida ? [[a.r, mede(saida).y]] : sai ? [[a.x, a.b], [a.x, mede(sai).y]] : [[a.r, a.y]];
        const y0 = p.at(-1)[1];
        if (entra !== n) { const y = mede(entra).y; p.push([meio, y0], [meio, y], [b.x, y], [b.x, b.t]); }
        else p.push([meio, y0], [meio, b.y], [b.l, b.y]);
      }
      return `<path class="${feito ? "feito" : ""}" d="${traco(p)}" marker-end="url(#${feito ? "ponta-feita" : "ponta"})"/>`;
    }).join("");
    /* a repetição tem a mensagem dela: a volta sai do bloco e entra nele mesmo */
    const rep = $(".repete:not(.desligado)", q);
    if (rep) { const a = mede(rep), y = [a.y + 16, a.y - 16]; h += `<path class="volta" d="${traco([[a.r, y[0]], [a.r + 14, y[0]], [a.r + 14, y[1]], [a.r, y[1]]])}" marker-end="url(#ponta)"/>`; }
    $(".fios", q).innerHTML = `<defs>${["ponta", "ponta-feita"].map((id) => `<marker id="${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z"/></marker>`).join("")}</defs>${h}`;
  }

  /* --- editor do bloco escolhido --- */
  /* cada aviso fica entre o anterior e o seguinte, e não muda de lado: o do dia é sempre no dia */
  function limites(a) {
    const l = fluxo().avisos, i = l.indexOf(a), [, , , min, max] = FAIXAS.find((f) => f[2](a.dias));
    return [Math.max(min, i ? l[i - 1].dias + 1 : min), Math.min(max, i < l.length - 1 ? l[i + 1].dias - 1 : max)];
  }

  const notaRepete = () => { const f = fluxo(); return f.repete ? `O bot para antes se o cliente pagar${f.resposta === "para" ? " ou responder" : ""}.` : "Depois do último aviso, o bot não manda mais nada."; };

  const campoTexto = (t) => `
      <div class="campo"><label class="form-label" for="texto-aviso">Mensagem</label>
        <textarea class="form-control" id="texto-aviso" data-k="texto" rows="5" maxlength="400">${esc(t)}</textarea>
        <div class="variaveis"><span>Inserir</span>${VARIAVEIS.map(([v, nome]) =>
          `<button type="button" data-k="v-${v}" data-variavel="${v}">${nome}</button>`).join("")}</div></div>`;

  let mostrado;
  function editor() {
    const a = aviso(), f = fluxo();
    if (mostrado !== undefined && mostrado !== sel) KX.aparece($(".editor-corpo", el));
    mostrado = sel;
    const titulo = a ? "Aviso" : sel === "repete" ? "Repetir até pagar" : "Quando o cliente responde";
    pinta($(".editor-topo", el), `${canto(a ? KX.canais[a.canal].icone : sel === "repete" ? "arrow-repeat" : "robot")}<h2 id="editor-nome">${titulo}</h2>
      ${a ? `<div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" id="ligado" data-k="ligado" ${a.ligado ? "checked" : ""}><label for="ligado">Ligado</label></div>` : ""}
      <button type="button" class="btn-close d-xxl-none" data-k="fecha" data-bs-dismiss="offcanvas" data-bs-target="#editor" aria-label="Fechar"></button>`);
    if (!a) {
      pinta($(".formulario", el), sel === "repete" ? `
        <div class="campo lado"><span class="form-label">Repete</span>${passador("repete", "dias entre as repetições", textoRepete(), f.repete > 0, f.repete < 15)}</div>
        ${f.repete ? `<div class="campo lado"><span class="form-label">Limite</span>${passador("vezes", "limite de repetições", `Até ${vezes(f)}`, f.vezes > 1, f.vezes < VEZES)}</div>` : ""}
        ${f.repete ? `<fieldset class="opcoes em-linha" data-k="onde"><legend class="form-label">Por onde repetir</legend>${CANAIS.map((k) =>
          `<div class="form-check"><input class="form-check-input" type="checkbox" name="repete-em" id="rep-${k}" data-k="rep-${k}" value="${k}" ${f.repeteEm.includes(k) ? "checked" : ""}><label for="rep-${k}">${ic(KX.canais[k].icone)}${KX.canais[k].nome}</label></div>`).join("")}</fieldset>` : ""}
        <p class="nota" data-k="nota">${notaRepete()}</p>${f.repete ? campoTexto(f.textoRepete) : ""}` : `
        <fieldset class="opcoes"><legend class="visually-hidden">O que o bot faz</legend>${Object.entries(RESPOSTAS).map(([k, t]) =>
          `<div class="form-check"><input class="form-check-input" type="radio" name="resposta" id="resp-${k}" data-k="r-${k}" value="${k}" ${f.resposta === k ? "checked" : ""}><label for="resp-${k}">${t}</label></div>`).join("")}</fieldset>
        <p class="nota">O chamado aparece no SAC para alguém da equipe continuar a conversa.</p>`);
      if (sel === "repete" && f.repete) previa(); else $(".previa", el).innerHTML = "";
      return;
    }
    const [min, max] = limites(a);
    pinta($(".formulario", el), `
      <div class="campo"><label class="form-label" for="nome-aviso">Nome</label>
        <input class="form-control" id="nome-aviso" data-k="nome" maxlength="32" autocomplete="off" value="${esc(a.nome)}"></div>
      <div class="campo"><span class="form-label">Quando sai</span>${passador("dias", "dias", KX.quando(a.dias), a.dias > min, a.dias < max)}</div>
      <div class="campo"><span class="form-label">Por onde</span>
        <div class="segmento" role="group" aria-label="Canal do aviso">${CANAIS.map((k) =>
          `<button type="button" data-k="cn-${k}" data-canal="${k}" aria-pressed="${a.canal === k}">${KX.canais[k].nome}</button>`).join("")}</div></div>${campoTexto(a.texto)}`);
    previa();
  }

  function previa() {
    const a = aviso(), nele = (x) => { const e = KX.avisoAtual(x); return a ? e === a : e?.id === "repete"; };
    /* o exemplo mostra a mensagem como ela sai no dia do envio */
    const c = { ...(quem || KX.emAberto().find((x) => !x.fluxo && nele(x)) || KX.clientes[0]), pago: false };
    if (!quem) c.fluxo = null; // no padrão, o exemplo segue o padrão
    const e = KX.envios(c).findLast((x) => (a ? x.chave === a.id : x.repeticao));
    const dia = e ? e.dias : a ? a.dias : (KX.avisosLigados(c).at(-1)?.dias || 0) + fluxo().repete;
    pinta($(".previa", el), `
      <h3 class="form-label">Como ${quem ? esc(primeiro(quem)) : "o cliente"} recebe</h3>
      <p class="balao">${esc(KX.mensagem({ texto: texto() }, c, dia)) || "Escreva a mensagem para ver o exemplo."}</p>
      ${a ? `<button type="button" class="btn btn-contorno" data-k="remove" data-remove>${ic("trash3")}Tirar do fluxo</button>` : ""}`);
  }

  const encargos = () => pinta($(".encargos-corpo", el), KX.encargosHtml());

  function tudo(anima) {
    if (!aviso() && !["repete", "resposta"].includes(sel)) sel = fluxo().avisos[0]?.id || "repete";
    cabeca(); quadro(anima === true); editor(); encargos();
  }

  /* em tela menor o editor é uma gaveta; no computador grande fica sempre ao lado */
  function mostraEditor(foco) {
    const alvo = () => { const n = foco && $("#nome-aviso", el); if (n) { n.focus({ preventScroll: true }); n.select(); } };
    if (!matchMedia("(max-width: 1399.98px)").matches) { alvo(); return; }
    $("#editor").addEventListener("shown.bs.offcanvas", alvo, { once: true });
    bootstrap.Offcanvas.getOrCreateInstance($("#editor")).show();
  }

  /* --- montar: adicionar, mover e tirar --- */
  /* dia para um bloco novo dentro do espaço livre */
  const diaLivre = (min, max) => (min === MIN ? Math.max(min, max - 2) : max === MAX ? Math.min(max, min + 6) : Math.round((min + max) / 2));

  function adiciona(canal, min, max) {
    const dias = diaLivre(min, max), lado = FAIXAS.find((f) => f[2](dias))[0];
    mexe((f) => {
      sel = `novo${seq++}`;
      f.avisos.push({ id: sel, nome: "Novo aviso", dias, canal, texto: TEXTOS[lado], ligado: true, novo: true });
    });
    tudo(true);
    mostraEditor(true);
  }
  function move(id, min, max) {
    const a = fluxo().avisos.find((x) => x.id === id);
    if (min - 1 === a.dias || max + 1 === a.dias) return; // soltou no mesmo lugar
    mexe((f) => { f.avisos.find((x) => x.id === id).dias = diaLivre(min, max); });
    sel = id;
    tudo(true);
  }

  function tira(id) {
    const dono = quem, seguia = quem && !quem.fluxo, l = fluxo().avisos, i = l.findIndex((a) => a.id === id);
    if (i < 0) return;
    const nome = l[i].nome || "Sem nome", viz = l[i + 1] || l[i - 1], tecla = $(".faixas", el).contains(document.activeElement);
    const foca = (x) => ($(`[data-k="p-${x}"]`, el) || $("button.vaga", el))?.focus({ preventScroll: true });
    let guardado;
    mexe((f) => { [guardado] = f.avisos.splice(i, 1); });
    if (sel === id) sel = viz?.id || "repete";
    bootstrap.Offcanvas.getInstance($("#editor"))?.hide();
    tudo(true);
    if (tecla) foca(viz?.id);
    KX.recado(`"${nome}" saiu do fluxo.${seguia ? ` ${dono.nome} agora tem um fluxo próprio.` : ""}`, () => {
      quem = dono;
      if (seguia) dono.fluxo = null; // volta a seguir o padrão, como estava
      else mexe((f) => { f.avisos.push(guardado); });
      sel = id;
      tudo(true); KX.contaAbas(); foca(id);
      KX.recado(`"${nome}" voltou para o fluxo.`);
    });
  }

  function ligaArraste() {
    let g = null, lixo = null;
    const vagas = () => [...el.querySelectorAll("[data-vaga]")];
    function anda() {
      if (!g?.fantasma) return;
      const { x, y } = g;
      g.fantasma.style.transform = `translate(${x - g.dx}px, ${y - g.dy}px)`;
      const lx = lixo?.getBoundingClientRect();
      g.fora = !!lx && x > lx.left - 8 && x < lx.right + 8 && y > lx.top - 8;
      lixo?.classList.toggle("aberta", g.fora);
      g.fantasma.classList.toggle("indo", g.fora);
      const rola = g.fora ? 0 : y > (lx ? lx.top - 40 : innerHeight - 90) ? 9 : y < 90 ? -9 : 0;
      if (rola) scrollBy({ top: rola, behavior: "instant" });
      let melhor = null, menor = 56;
      for (const v of g.fora ? [] : vagas()) {
        const r = v.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
        if (d < menor) { menor = d; melhor = v; }
      }
      if (melhor !== g.vaga) { g.vaga?.classList.remove("alvo-vaga"); melhor?.classList.add("alvo-vaga"); g.vaga = melhor; }
      requestAnimationFrame(anda);
    }
    function solta(vale) {
      const fim = g; g = null;
      if (lixo) KX.some(lixo);
      lixo = null;
      if (!fim?.fantasma) return;
      KX.some(fim.fantasma, 0, vale && fim.fora ? .55 : .7); fim.fonte.classList.remove("saindo"); fim.vaga?.classList.remove("alvo-vaga");
      $(".quadro", el).classList.remove("arrastando");
      /* o clique que vem junto com o soltar não conta */
      const para = (e) => { e.stopPropagation(); e.preventDefault(); };
      addEventListener("click", para, { capture: true, once: true });
      setTimeout(() => removeEventListener("click", para, true), 60);
      if (vale && fim.fora) { tira(fim.id); return; }
      if (!vale || !fim.vaga) return;
      const [min, max] = fim.vaga.dataset.vaga.split(",").map(Number);
      if (fim.canal) adiciona(fim.canal, min, max); else move(fim.id, min, max);
    }
    el.addEventListener("pointerdown", (e) => {
      const canal = e.target.closest("[data-canal-novo]"), no = e.target.closest(".no-aviso"), fonte = canal || no;
      if (!fonte || e.button || e.target.closest(".tira") || (no && e.pointerType !== "mouse" && !e.target.closest(".pega"))) return;
      g = { fonte, canal: canal?.dataset.canalNovo, id: no?.dataset.no, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
    });
    addEventListener("pointermove", (e) => {
      if (!g) return;
      g.x = e.clientX; g.y = e.clientY;
      if (g.fantasma || Math.hypot(g.x - g.x0, g.y - g.y0) < 6) return;
      const r = g.fonte.getBoundingClientRect();
      g.dx = g.x0 - r.left; g.dy = g.y0 - r.top;
      g.fantasma = g.fonte.cloneNode(true);
      g.fantasma.classList.add("fantasma");
      g.fantasma.setAttribute("aria-hidden", "true");
      g.fantasma.style.width = `${r.width}px`;
      document.body.append(g.fantasma);
      g.fonte.classList.add("saindo");
      /* um bloco que já está no fluxo também pode sair dele: a lixeira aparece enquanto ele é arrastado */
      if (g.id) {
        lixo = document.createElement("div");
        lixo.className = "lixeira";
        lixo.setAttribute("aria-hidden", "true");
        lixo.innerHTML = `${ic("trash3")}Solte aqui para tirar`;
        document.body.append(lixo);
      }
      $(".quadro", el).classList.add("arrastando");
      anda();
    });
    addEventListener("pointerup", () => solta(true));
    addEventListener("pointercancel", () => solta(false));
    addEventListener("keydown", (e) => { if (e.key === "Escape") solta(false); });
  }

  /* a ficha do cliente abre o montador já no fluxo dele */
  KX.montaFluxo = (c) => { quem = c; sel = c && KX.proximoEnvio(c)?.a.id || sel; };

  KX.telaAvisos = {
    titulo: "Avisos",
    monta(tela) {
      el = tela;
      el.innerHTML = `
        <div class="abertura painel"><div><h1 id="t-avisos">Fluxo de avisos</h1><p class="resumo">Exemplo: nada é enviado e as mudanças somem ao recarregar</p></div></div>
        <div class="montador">
          <section class="painel quem" aria-label="De quem é o fluxo"></section>
          <section class="painel g-quadro" aria-label="Fluxo">
            <div class="paleta">${canto("diagram-3")}<span class="paleta-dica">Arraste para o fluxo</span>${CANAIS.map((k) =>
              `<button type="button" data-canal-novo="${k}" aria-label="Novo aviso por ${KX.canais[k].nome}">${ic(KX.canais[k].icone)}${KX.canais[k].nome}</button>`).join("")}</div>
            <div class="quadro"><svg class="fios" aria-hidden="true"></svg><div class="faixas"></div></div></section>
          <section class="painel encargos"><div class="cabeca">${canto("percent")}<h2>Multa e juros</h2></div><div class="encargos-corpo"></div></section>
          <aside class="offcanvas-xxl offcanvas-end editor" tabindex="-1" id="editor" aria-labelledby="editor-nome"><div class="painel">
            <div class="cabeca editor-topo"></div><div class="editor-corpo"><div class="formulario"></div><div class="previa"></div></div></div></aside>
        </div>`;
      el.addEventListener("click", (ev) => {
        const b = ev.target.closest("button");
        if (!b) return;
        const d = b.dataset;
        if (d.passo) { sel = d.passo; quadro(); editor(); mostraEditor(); }
        else if (d.tira) tira(d.tira);
        else if (d.vaga) adiciona("whatsapp", ...d.vaga.split(",").map(Number));
        else if (d.canalNovo) {
          /* sem arrastar: entra logo depois do bloco escolhido, ou no primeiro espaço livre */
          const l = [...el.querySelectorAll(".faixas .vaga")], i = l.findIndex((v) => v.previousElementSibling?.dataset.no === sel);
          const v = l.slice(Math.max(i, 0)).concat(l).find((x) => x.matches("button"));
          if (v) adiciona(d.canalNovo, ...v.dataset.vaga.split(",").map(Number));
        } else if (d.ajuste) {
          const n = +d.passoValor;
          if (d.ajuste === "dias") mexe(() => { aviso().dias += n; });
          else if (d.ajuste === "repete" || d.ajuste === "vezes") mexe((f) => { f[d.ajuste] += n; });
          else KX.regras[d.ajuste] += n * .5;
          KX.comMovimento($(".formulario", el), ".campo, .opcoes, .nota", () => tudo());
        } else if (d.canal) { mexe(() => { aviso().canal = d.canal; }); tudo(); }
        else if (d.variavel) {
          const t = $("#texto-aviso", el), v = `{${d.variavel}}`;
          if (t.value.length - (t.selectionEnd - t.selectionStart) + v.length > t.maxLength) { KX.recado("A mensagem chegou ao limite de 400 letras."); return; }
          t.setRangeText(v, t.selectionStart, t.selectionEnd, "end");
          escreve(t.value);
          t.focus(); cabeca(); previa();
        } else if ("remove" in d) tira(sel);
        else if ("padrao" in d) {
          quem.fluxo = null;
          KX.recado(`${quem.nome} voltou a seguir o fluxo padrão.`);
          tudo(true); KX.contaAbas();
        }
      });
      el.addEventListener("input", (ev) => {
        const t = ev.target;
        if (t.id === "texto-aviso") { escreve(t.value); cabeca(); previa(); }
        if (t.id === "nome-aviso") { mexe(() => { aviso().nome = t.value.trim(); }); cabeca(); quadro(); }
        if (t.id === "ligado") { mexe(() => { aviso().ligado = t.checked; }); cabeca(); quadro(); previa(); }
        if (t.name === "repete-em") {
          const em = CANAIS.filter((k) => $(`#rep-${k}`, el).checked);
          if (!em.length) { t.checked = true; KX.recado("Escolha pelo menos um meio. Para parar de repetir, baixe até \"Não repete\"."); return; }
          mexe((f) => { f.repeteEm = em; });
          cabeca(); quadro();
        }
        if (t.name === "resposta") { mexe((f) => { f.resposta = t.value; }); cabeca(); quadro(); }
        if (t.id === "bot") { if (quem) quem.pausado = !t.checked; else KX.bot.pausado = !t.checked; tudo(); KX.contaAbas(); }
        if (t.id === "quem") { KX.montaFluxo(t.value === "" ? null : KX.clientes[t.value]); tudo(true); }
      });
      el.addEventListener("keydown", (ev) => {
        const n = ev.key === "Delete" && ev.target.closest(".no-aviso");
        if (n) tira(n.dataset.no);
      });
      ligaArraste();
      new ResizeObserver(fios).observe($(".faixas", el));
      addEventListener("hashchange", () => { KX.semDesfazer(); bootstrap.Offcanvas.getInstance($("#editor"))?.hide(); });
    },
    atualiza: () => tudo(),
  };
})();
