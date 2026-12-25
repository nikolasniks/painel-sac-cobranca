"use strict";
(() => {
  const { $, ic, reais, plural, esc, pinta, canto } = KX;
  const POUCOS = 4;
  let el, modo = "atraso", ponto = null, todos = false, atual;

  const maiuscula = (t) => t.replace(/^./, (x) => x.toUpperCase());
  const data = (f, d = KX.hoje) => new Intl.DateTimeFormat("pt-BR", f).format(d);
  const vencidos = () => KX.emAberto().filter((c) => c.venc < 0);
  const pagos = () => KX.clientes.filter((c) => c.pago);

  function hoje() {
    /* em dia de pausa, mostra o que sai no próximo dia de envio, sem o botão de enviar */
    const pausa = KX.semEnvioHoje(), dia = KX.achaDia(0), quando = dia === 1 ? "amanhã" : KX.diaMes(dia);
    const l = KX.enviosDoDia(dia), vistos = todos ? l : l.slice(0, POUCOS);
    return `
      <div class="cabeca">${canto("bell")}<h2>Avisos de ${pausa ? quando : "hoje"}</h2>
        ${l.length > POUCOS ? `<button type="button" class="link" data-k="ver" data-ver aria-expanded="${todos}">${todos ? "Mostrar menos" : `Ver os ${l.length}`}</button>` : ""}</div>
      ${pausa && !KX.bot.pausado ? `<p class="pausa-hoje" data-k="pausa">${pausa}: o bot não envia. ${l.length ? `${plural(l.length, "aviso sai", "avisos saem")} ${dia === 1 ? "amanhã" : `em ${quando}`}.` : ""}</p>` : ""}
      ${l.length ? `<table class="tabela t-hoje"><thead><tr data-k="cab"><th scope="col" class="t-cli">Cliente</th><th scope="col" class="t-sit">Situação</th><th scope="col" class="t-etapa">Aviso</th>
        <th scope="col" class="t-canal">Sai por</th><th scope="col" class="t-val">Valor atual</th><th scope="col" class="t-acao"><span class="visually-hidden">Ação</span></th></tr></thead>
        <tbody>${vistos.map(({ c, e }) => {
          const s = KX.situacao(c), canal = KX.meios(e).replace(/^e/, "E");
          return `<tr data-ficha="${c.id}">
            <td class="t-cli"><button type="button" class="t-abre">${esc(c.nome)}<small class="so-celular">${esc(e.nome)}, ${KX.por(e)}</small></button></td>
            <td class="t-sit"><span class="selo selo-${s.id}">${s.nome}</span></td>
            <td class="t-etapa">${esc(e.nome)}</td><td class="t-canal">${canal}</td>
            <td class="t-val">${reais(KX.devido(c))}</td>
            <td class="t-acao">${pausa ? "" : `<button type="button" class="btn btn-contorno" data-k="env${c.id}" data-enviar="${c.id}" aria-label="Enviar aviso para ${esc(c.nome)}">Enviar</button>`}</td></tr>`;
        }).join("")}</tbody></table>` : `<p class="vazio-txt" data-k="vazio">Nenhum aviso para enviar agora.</p>`}`;
  }

  function carteira() {
    const total = KX.soma(KX.clientes) || 1;
    return `<div class="cabeca">${canto("wallet2")}<h2>Cobranças do mês</h2></div><div class="aros">${[
      ["vencido", "Vencido", vencidos()],
      ["avencer", "A vencer", KX.emAberto().filter((c) => c.venc >= 0)],
      ["pago", "Pago", pagos()],
    ].map(([id, nome, l]) => {
      const v = KX.soma(l), pct = Math.round(v / total * 100);
      return `<a class="aro aro-${id}" href="#clientes" data-situacao="${id}">
        <span class="roda"><svg viewBox="0 0 62 62" aria-hidden="true"><circle cx="31" cy="31" r="28"/><circle class="arco" cx="31" cy="31" r="28" pathLength="100" stroke-dasharray="${pct} 100"/></svg>${pct}%</span>
        <span>${nome}<b>${reais(v)}</b><small>${plural(l.length, "cliente", "clientes")}</small></span></a>`;
    }).join("")}</div>`;
  }

  function atraso() {
    const faixas = [["Até 7 dias", 1, 7], ["8 a 15 dias", 8, 15], ["16 a 30 dias", 16, 30], ["Mais de 30 dias", 31, Infinity]]
      .map(([nome, de, ate]) => [nome, KX.soma(vencidos().filter((c) => -c.venc >= de && -c.venc <= ate))]);
    const max = Math.max(...faixas.map((f) => f[1]), 1);
    return `<div class="cabeca">${canto("clock-history")}<h2>Tempo de atraso</h2></div><ul class="tempos">${faixas.map(([nome, v]) =>
      `<li><span class="num">${reais(v)}</span><span class="fio fio-vencido"><b style="transform:translateX(${(v / max - 1) * 100}%)"></b></span><span>${nome}</span></li>`).join("")}</ul>`;
  }

  function sac() {
    const l = KX.chamados.filter((x) => x.etapa !== "resolvido").sort((a, b) => a.prazo - b.prazo);
    return `<div class="cabeca">${canto("headset")}<h2>Atendimento</h2><a class="link" href="#sac">${plural(l.length, "aberto", "abertos")}</a></div>
      <ul class="fila-sac">${l.slice(0, 12).map((x) => `<li data-id="${x.id}" data-chamado="${x.id}"><button type="button" class="ch-abre" data-k="ab-${x.id}">${esc(x.texto)}<small>${esc(KX.clientes[x.cliente].nome)}</small></button>${KX.prazo(x)}</li>`).join("")
        || `<li class="vazio-txt">Nenhum chamado aberto.</li>`}</ul>
      <button type="button" class="rodape" data-k="novo" data-bs-toggle="modal" data-bs-target="#novo-chamado">${ic("plus-lg")}Novo chamado</button>`;
  }

  /* --- gráfico --- */
  function serie() {
    const meses = (antes, agora) => [...antes, agora].map((v, i, l) => {
      const d = new Date(KX.hoje.getFullYear(), KX.hoje.getMonth() - (l.length - 1 - i), 1), fim = i === l.length - 1;
      return { v, eixo: data({ month: "short" }, d).replace(".", ""), nome: maiuscula(data({ month: "long" }, d)) + (fim ? ", até hoje" : "") };
    });
    if (modo === "avencer") {
      const p = [0, 1, 2, 3, 4, 5, 6].map((n) => {
        const l = KX.emAberto().filter((c) => c.venc === n), d = KX.data(n);
        return { v: KX.soma(l), eixo: n ? data({ weekday: "short" }, d).replace(".", "") : "hoje", nome: `${KX.diaMes(n)}: ${l.map((c) => c.nome).join(" e ") || "nenhum vencimento"}` };
      });
      return { cor: "avencer", p, total: p.reduce((t, x) => t + x.v, 0), texto: "vencem em 7 dias" };
    }
    const recebido = modo === "recebido", p = recebido ? meses(KX.historico, KX.soma(pagos())) : meses(KX.atrasos, KX.soma(vencidos()));
    p.forEach((x, i) => {
      if (!i || (recebido && i === p.length - 1)) return;
      const dif = Math.round((x.v / p[i - 1].v - 1) * 100);
      x.nome += dif ? `, ${Math.abs(dif)}% ${dif > 0 ? "acima" : "abaixo"} de ${data({ month: "long" }, new Date(KX.hoje.getFullYear(), KX.hoje.getMonth() - (p.length - i), 1))}` : "";
    });
    return { cor: recebido ? "pago" : "vencido", p, parcial: recebido, total: p.at(-1).v, texto: recebido ? `recebidos em ${data({ month: "long" })}` : "em atraso hoje" };
  }

  /* curva que passa por todos os pontos sem inventar picos entre eles */
  function curva(pts) {
    const n = pts.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    return pts.slice(1).map(([x, y], i) => {
      const [x0, y0] = pts[i], h = (x - x0) / 3;
      return `C${[x0 + h, y0 + m[i] * h, x - h, y - m[i + 1] * h, x, y].map((v) => v.toFixed(2)).join(" ")}`;
    });
  }

  function grafico() {
    const s = serie(), max = Math.max(...s.p.map((x) => x.v), 1);
    const passo = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 50000].find((x) => max / x <= 3) || max / 3;
    const topo = Math.ceil(max / passo) * passo, marcas = Array.from({ length: Math.round(topo / passo) + 1 }, (_, i) => i * passo);
    const pts = s.p.map((x, i) => [(i + .5) / s.p.length * 100, 100 - x.v / topo * 100]);
    const c = curva(pts), ini = `M${pts[0].map((v) => v.toFixed(2)).join(" ")}`, fim = s.parcial ? c.length - 1 : c.length;
    atual = { ...s, pts };
    if (ponto === null) ponto = s.p.reduce((k, x, i) => (x.v > s.p[k].v ? i : k), 0); // começa no maior valor
    return `
      <div class="cabeca">${canto("graph-up")}<h2>Evolução</h2>
        <div class="segmento" role="group" aria-label="O que mostrar no gráfico">${[["atraso", "Em atraso"], ["recebido", "Recebido"], ["avencer", "A vencer"]].map(([k, t]) =>
          `<button type="button" data-k="m-${k}" data-modo="${k}" aria-pressed="${modo === k}">${t}</button>`).join("")}</div></div>
      <div class="graf-topo"><p class="grande"><b>${reais(s.total)}</b>${s.texto}</p><p class="detalhe"></p></div>
      <div class="graf cor-g-${s.cor}">
        <ul class="eixo-y" aria-hidden="true">${marcas.map((v) => `<li style="bottom:${v / topo * 100}%">${v >= 1000 ? `${(v / 1000).toLocaleString("pt-BR")} mil` : v}</li>`).join("")}</ul>
        <div class="desenho" role="slider" tabindex="0" data-k="graf" aria-label="Percorrer o gráfico" aria-valuemin="1" aria-valuemax="${s.p.length}">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <linearGradient id="fundo-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".62"/><stop offset="1" stop-color="currentColor" stop-opacity=".03"/></linearGradient>
            ${marcas.map((v) => `<path class="grade" vector-effect="non-scaling-stroke" d="M0 ${100 - v / topo * 100}H100"/>`).join("")}
            <g class="sobe-graf"><path class="area" d="${ini}${c.join("")}L${pts.at(-1)[0]} 100L${pts[0][0]} 100Z"/>
              <path class="linha-graf" vector-effect="non-scaling-stroke" d="${ini}${c.slice(0, fim).join("")}"/>
              ${s.parcial ? `<path class="linha-graf parcial" vector-effect="non-scaling-stroke" d="M${pts.at(-2).join(" ")}${c.at(-1)}"/>` : ""}</g></svg>
          <div class="alvo" aria-hidden="true"><i></i><b><span></span></b></div></div>
        <ol class="eixo-x${s.p.length > 7 ? " muitos" : ""}" aria-hidden="true">${s.p.map((x) => `<li>${x.eixo}</li>`).join("")}</ol>
      </div>`;
  }

  /* leva a marca até o ponto escolhido, sem redesenhar o gráfico */
  function marca() {
    const [x, y] = atual.pts[ponto], p = atual.p[ponto], alvo = $(".alvo", el), d = $(".desenho", el);
    alvo.style.transform = `translate(${x}cqw, ${y}cqh)`;
    alvo.classList.toggle("no-fim", x > 88);
    alvo.classList.toggle("no-inicio", x < 12);
    $("span", alvo).textContent = reais(p.v);
    $(".detalhe", el).textContent = p.nome;
    [...$(".eixo-x", el).children].forEach((li, i) => li.toggleAttribute("data-ativo", i === ponto));
    d.setAttribute("aria-valuenow", ponto + 1);
    d.setAttribute("aria-valuetext", `${p.nome}: ${reais(p.v)}`);
  }
  function vai(i) {
    i = Math.max(0, Math.min(atual.p.length - 1, i));
    if (i !== ponto) { ponto = i; marca(); }
  }
  const redesenhaLista = (k, f) => { const w = $(`.g-${k}`, el); KX.comMovimento(w, "tr[data-ficha], tr[data-k], li[data-id], .vazio-txt[data-k], .pausa-hoje, .link[data-k], .btn[data-k=todos]", () => pinta(w, f())); };
  const redesenha = () => { pinta($(".g-grafico", el), grafico()); marca(); };

  KX.telaInicio = {
    titulo: "Início",
    monta(tela) {
      el = tela;
      el.innerHTML = `
        <div class="abertura painel inicio-topo"><div><h1 id="t-inicio">Cobrança de ${data({ month: "long" })}</h1><p class="resumo">${maiuscula(data({ weekday: "long", day: "numeric", month: "long" }))}</p></div>
          <span class="g-enviar"></span></div>
        <div class="inicio">
          <div class="total inicio-total g-total"></div>
          <section class="painel g-hoje"></section>
          <section class="painel g-carteira"></section>
          <section class="painel g-atraso"></section>
          <section class="painel g-grafico"></section>
          <section class="painel g-sac"></section>
        </div>`;
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-enviar],[data-enviar-todos],[data-situacao],[data-modo],[data-ver]");
        if (!b) return;
        const d = b.dataset;
        if (d.modo) { modo = d.modo; ponto = null; redesenha(); $(".g-grafico", el).classList.add("nova"); }
        else if (d.situacao) KX.filtraClientes({ situacao: d.situacao });
        else if ("ver" in d) { todos = !todos; redesenhaLista("hoje", hoje); }
        else if (d.enviar) {
          const c = KX.clientes[d.enviar];
          KX.enviar(c, KX.proximoEnvio(c));
          KX.atualizaTela();
        } else {
          const l = KX.enviosDeHoje();
          l.forEach(({ c, e: envio }) => { c.enviados[envio.chave] = true; });
          KX.recado(`Simulação: ${l.length} avisos marcados como enviados. Nada foi enviado de verdade.`);
          KX.atualizaTela();
        }
      });
      const aponta = (e) => {
        const d = e.target.closest(".desenho");
        if (!d) return;
        const r = d.getBoundingClientRect();
        vai(Math.floor((e.clientX - r.left) / r.width * atual.p.length));
      };
      el.addEventListener("pointermove", aponta);
      el.addEventListener("pointerdown", aponta);
      el.addEventListener("keydown", (e) => {
        if (!e.target.matches(".desenho")) return;
        const i = { ArrowLeft: ponto - 1, ArrowDown: ponto - 1, ArrowRight: ponto + 1, ArrowUp: ponto + 1, Home: 0, End: Infinity }[e.key];
        if (i !== undefined) { e.preventDefault(); vai(i); }
      });
    },
    atualiza() {
      const n = KX.enviosDeHoje().length;
      const enviar = () => (n > 1 ? `<button type="button" class="btn btn-primary" data-k="todos" data-enviar-todos>Enviar os ${n} avisos</button>` : "");
      for (const [k, f] of Object.entries({ enviar, hoje, carteira, atraso, sac })) redesenhaLista(k, f);
      redesenha();
    },
  };
})();
