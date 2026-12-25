/* Contas, datas e pequenas funções usadas por todas as telas. */
"use strict";
(() => {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const curta = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
  const comAno = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });

  /* feriados nacionais e do Distrito Federal. Carnaval e Corpus Christi são pontos facultativos e ficam de fora. */
  const FERIADOS = {
    "1/1": "Ano-Novo", "21/4": "Tiradentes", "1/5": "Dia do Trabalho", "7/9": "Independência", "12/10": "Nossa Senhora Aparecida", "2/11": "Finados",
    "15/11": "Proclamação da República", "20/11": "Consciência Negra", "30/11": "Dia do Evangélico", "25/12": "Natal",
  };
  function pascoa(ano) {
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return new Date(ano, Math.floor(n / 31) - 1, (n % 31) + 1);
  }

  Object.assign(KX, {
    hoje,
    data(dias) { const d = new Date(hoje); d.setDate(d.getDate() + dias); return d; },
    /* longe de hoje, a data mostra também o ano */
    diaMes: (dias) => (Math.abs(dias) > 180 ? comAno : curta).format(KX.data(dias)),
    semAcento: (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(),
    reais: (v) => moeda.format(v),
    plural: (n, um, varios) => `${n} ${n === 1 ? um : varios}`,
    esc: (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`),
    canto: (nome) => `<span class="canto" aria-hidden="true">${KX.ic(nome)}</span>`,
    ic: (nome) => `<svg class="ic" aria-hidden="true"><use href="#i-${nome}"/></svg>`,
    $: (sel, base = document) => base.querySelector(sel),
    calmo: () => matchMedia("(prefers-reduced-motion: reduce)").matches,

    /* troca o conteúdo sem perder o foco de quem usa teclado ou leitor de tela */
    pinta(el, html) {
      const chave = el.contains(document.activeElement) ? document.activeElement.dataset.k : null;
      el.innerHTML = html;
      if (!chave) return;
      let alvo = [...el.querySelectorAll("[data-k]")].find((x) => x.dataset.k === chave);
      /* o botão sumiu ou foi desativado: o foco vai para o vizinho */
      if (!alvo || alvo.disabled) alvo = alvo?.parentElement.querySelector("button:enabled") || el.querySelector("button:enabled, a");
      alvo?.focus({ preventScroll: true });
    },

    /* pares de nome e valor, um por linha; os vazios ficam de fora */
    linhas: (l) => `<dl class="contas">${l.filter((x) => x && x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${KX.esc(v)}</dd></div>`).join("")}</dl>`,

    /* com uma função em "desfaz", o recado ganha o botão Desfazer */
    recado(texto, desfaz) {
      const el = KX.$("#recado"), b = KX.$("[data-desfaz]", el);
      KX.$(".toast-body", el).textContent = texto;
      b.hidden = !desfaz;
      b.onclick = desfaz || null;
      bootstrap.Toast.getOrCreateInstance(el).show();
    },
    /* depois de outra mudança, desfazer a anterior não vale mais */
    semDesfazer() {
      const b = KX.$("#recado [data-desfaz]");
      b.hidden = true;
      b.onclick = null;
    },

    /* botões em que só um fica marcado, dentro de um formulário */
    escolhas: (nome, itens, marcado) => itens.map(([k, v]) =>
      `<input type="radio" class="btn-check" name="${nome}" id="${nome}-${k}" value="${k}" ${k === marcado ? "checked" : ""}><label for="${nome}-${k}">${v.nome}</label>`).join(""),

    /* botões de menos e mais em volta de um valor */
    passador: (id, rotulo, texto, menos, mais) => `
      <div class="passador" role="group" aria-label="${rotulo}">
        <button type="button" data-k="${id}-" data-ajuste="${id}" data-passo-valor="-1" aria-label="Diminuir ${rotulo}" ${menos ? "" : "disabled"}>${KX.ic("dash-lg")}</button>
        <output aria-live="polite">${texto}</output>
        <button type="button" data-k="${id}+" data-ajuste="${id}" data-passo-valor="1" aria-label="Aumentar ${rotulo}" ${mais ? "" : "disabled"}>${KX.ic("plus-lg")}</button>
      </div>`,

    /* --- dias em que o bot envia; "dias" conta a partir de hoje --- */
    feriado(dias) {
      const d = KX.data(dias), santa = pascoa(d.getFullYear());
      santa.setDate(santa.getDate() - 2);
      const dia = (x) => `${x.getDate()}/${x.getMonth() + 1}`;
      return dia(santa) === dia(d) ? "Sexta-feira Santa" : FERIADOS[dia(d)] || "";
    },
    diaDeEnvio: (dias) => KX.bot.dias.includes(KX.data(dias).getDay()) && !(KX.bot.semFeriado && KX.feriado(dias)),
    /* o primeiro dia de envio a partir de um dia, para a frente (1) ou para trás (-1) */
    achaDia(dias, passo = 1) { for (let n = 0; n < 60 && !KX.diaDeEnvio(dias); n++) dias += passo; return dias; },
    /* por que o bot não envia hoje; vazio quando envia */
    semEnvioHoje() {
      if (KX.diaDeEnvio(0)) return "";
      const f = KX.bot.semFeriado && KX.feriado(0);
      return f ? `Hoje é feriado (${f})` : `Hoje é ${new Intl.DateTimeFormat("pt-BR", { weekday: "long" }).format(hoje)}`;
    },

    /* --- cobrança --- */
    encargosHtml() {
      const r = KX.regras, pct = (n) => `${n.toLocaleString("pt-BR")}%`;
      const c = KX.clientes[0], e = KX.encargos({ ...c, venc: -30, pago: false });
      return `
        <div class="encargo"><span>Multa por atraso</span>${KX.passador("multa", "multa", pct(r.multa), r.multa > 0, r.multa < 10)}</div>
        <div class="encargo"><span>Juros ao mês</span>${KX.passador("juros", "juros", pct(r.juros), r.juros > 0, r.juros < 10)}</div>
        <p class="nota">Vale para todos. Uma parcela de ${KX.reais(c.valor)} com 30 dias de atraso vai para <strong>${KX.reais(e.total)}</strong>.</p>`;
    },
    situacao(c) {
      if (c.pago) return { id: "pago", nome: "Pago" };
      if (c.venc < 0) return { id: "vencido", nome: `Vencido há ${KX.plural(-c.venc, "dia", "dias")}` };
      if (c.venc === 0) return { id: "avencer", nome: "Vence hoje" };
      return { id: "avencer", nome: c.venc === 1 ? "Vence amanhã" : `Vence em ${c.venc} dias` };
    },
    encargos(c) {
      const atraso = c.pago ? 0 : Math.max(0, -c.venc);
      const centavos = (v) => Math.round(v * 100) / 100;
      const multa = atraso ? centavos(c.valor * KX.regras.multa / 100) : 0;
      const juros = centavos(c.valor * (KX.regras.juros / 100) * (atraso / 30));
      return { multa, juros, total: c.valor + multa + juros };
    },
    /* por onde dá para falar com quem foi cadastrado: sem e-mail o aviso vai por WhatsApp, e sem WhatsApp vai por e-mail */
    alcanca(c, canais) {
      if (!c.contato) return canais;
      const l = canais.filter((k) => c.contato[k === "email" ? "email" : "fone"]);
      return l.length ? l : [c.contato.fone ? "whatsapp" : "email"];
    },
    fluxoDe: (c) => c?.fluxo || KX.padrao,
    avisosLigados: (c) => KX.fluxoDe(c).avisos.filter((a) => a.ligado),
    /* todos os envios de um cliente: os avisos ligados e, depois do último, as repetições até pagar ou chegar ao limite.
       A lista vai até o primeiro envio que ainda falta fazer.
       "dias" é o dia em que o envio sai mesmo. Quando o dia montado no fluxo é de pausa, o aviso de antes do vencimento é adiantado
       e os outros esperam o próximo dia de envio. Nunca saem dois no mesmo dia: o seguinte anda mais um. */
    envios(c) {
      if (c.pago) return [];
      const f = KX.fluxoDe(c), avisos = KX.avisosLigados(c), acha = (dias, passo) => KX.achaDia(c.venc + dias, passo) - c.venc;
      const l = avisos.map((a) => ({ a, dias: a.dias, nome: a.nome, chave: a.id, canais: KX.alcanca(c, [a.canal]) }));
      const antes = l.filter((e) => e.dias < 0), depois = l.filter((e) => e.dias >= 0);
      let livre = -1;
      for (const e of antes.reverse()) { e.dias = acha(Math.min(e.dias, livre), -1); livre = e.dias - 1; }
      livre = 0;
      const espera = (e) => { e.dias = acha(Math.max(e.dias, livre), 1); livre = e.dias + 1; return e; };
      depois.forEach(espera);
      const ultimo = avisos.at(-1)?.dias, falta = (e) => e.dias >= -c.venc && !c.enviados[e.chave];
      if (!(ultimo > 0) || !(f.repete > 0)) return l;
      for (let n = 1, dia = ultimo + f.repete; n <= f.vezes && !l.some(falta); dia += f.repete) {
        const a = { id: "repete", nome: `Repetição ${n}`, texto: f.textoRepete, novo: avisos.at(-1).novo };
        const e = espera({ a, dias: dia, nome: a.nome, chave: `dia${dia}`, canais: KX.alcanca(c, f.repeteEm), repeticao: n });
        if (e.dias < -c.venc && !KX.saiu(c, e)) continue; // o dia passou antes de o cliente ou o aviso existir: não gasta o limite
        l.push(e);
        n++;
      }
      return l;
    },
    /* todas as repetições já saíram e a pessoa ainda deve */
    noLimite(c) { const e = KX.envios(c).at(-1); return !!e?.repeticao && e.repeticao >= KX.fluxoDe(c).vezes && KX.saiu(c, e); },
    /* já saiu? um aviso ou um cliente criado agora não conta como enviado nos dias que passaram */
    saiu: (c, e) => !!c.enviados[e.chave] || (e.dias < -c.venc && !e.a.novo && !c.novo),
    /* etapa em que o cliente está: último envio cujo dia já chegou ou que foi feito antes da hora */
    avisoAtual: (c) => KX.envios(c).filter((e) => e.dias === -c.venc || KX.saiu(c, e)).pop()?.a || null,
    parado: (c) => KX.bot.pausado || !!c.pausado,
    /* primeiro envio de hoje em diante que ainda não foi feito; com o bot pausado, nenhum */
    proximoEnvio: (c) => (KX.parado(c) ? null : KX.envios(c).find((e) => e.dias >= -c.venc && !c.enviados[e.chave]) || null),
    /* o que sai em um dia, contado a partir de hoje */
    enviosDoDia: (dia) => KX.clientes.flatMap((c) => {
      const e = KX.proximoEnvio(c);
      return e && e.dias === dia - c.venc ? [{ c, e }] : [];
    }),
    enviosDeHoje: () => KX.enviosDoDia(0),
    /* "WhatsApp, e-mail e SMS": serve para um envio, que tem "canais", e para um chamado, que tem um "canal" só */
    meios: (x) => new Intl.ListFormat("pt-BR").format((x.canais || [x.canal]).map((k) => KX.canais[k].nome.replace(/^(E-|T)/, (t) => t.toLowerCase()))),
    por: (x) => `por ${KX.meios(x)}`,
    quando(dias) {
      if (dias === 0) return "No dia do vencimento";
      return `${KX.plural(Math.abs(dias), "dia", "dias")} ${dias < 0 ? "antes" : "depois"}`;
    },
    /* "dias" simula a mensagem no dia do envio, com os juros até lá */
    mensagem(a, c, dias = -c.venc) {
      const troca = {
        nome: c.nome.split(" ")[0], valor: KX.reais(c.valor),
        vencimento: KX.diaMes(c.venc), atualizado: KX.reais(KX.encargos({ ...c, venc: -dias }).total),
        boleto: `pagar.exemplo/${1001 + c.id}`, // endereço inventado: o de verdade virá do ASAAS
      };
      return a.texto.replace(/\{(\w+)\}/g, (tudo, k) => (Object.hasOwn(troca, k) ? troca[k] : tudo));
    },
    enviar(c, e) {
      if (!e) return;
      c.enviados[e.chave] = true;
      KX.recado(`Simulação: "${e.nome}" para ${c.nome}, ${KX.por(e)}. Nada foi enviado de verdade.`);
    },
    /* o que a pessoa deve hoje, já com multa e juros: é o valor usado em todas as telas */
    devido: (c) => KX.encargos(c).total,
    soma: (lista) => lista.reduce((t, c) => t + KX.devido(c), 0),
    /* o número da unidade nunca se separa do bloco na quebra de linha */
    onde: (c) => KX.esc(`${c.local}, ${c.unidade.replace(/ /g, "\u00a0")}`),
    emAberto: () => KX.clientes.filter((c) => !c.pago),
  });
})();
