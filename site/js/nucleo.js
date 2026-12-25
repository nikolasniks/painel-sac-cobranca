/* Contas, datas e pequenas funções usadas por todas as telas. */
"use strict";
(() => {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const curta = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

  Object.assign(KX, {
    hoje,
    data(dias) { const d = new Date(hoje); d.setDate(d.getDate() + dias); return d; },
    diaMes: (dias) => curta.format(KX.data(dias)),
    semAcento: (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(),
    reais: (v) => moeda.format(v),
    plural: (n, um, varios) => `${n} ${n === 1 ? um : varios}`,
    esc: (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`),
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

    recado(texto) {
      const el = KX.$("#recado");
      KX.$(".toast-body", el).textContent = texto;
      bootstrap.Toast.getOrCreateInstance(el).show();
    },

    /* --- cobrança --- */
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
    avisosLigados: () => KX.avisos.filter((a) => a.ligado),
    /* todos os envios de um cliente: os avisos ligados e, depois do último, as repetições até pagar.
       A lista vai até o primeiro envio que ainda falta fazer. */
    envios(c) {
      if (c.pago) return [];
      const l = KX.avisosLigados().map((a) => ({ a, dias: a.dias, nome: a.nome, chave: a.id }));
      const fim = l.at(-1), passo = KX.regras.repete;
      if (!fim || fim.dias <= 0 || !(passo > 0)) return l;
      const falta = (e) => e.dias >= -c.venc && !c.enviados[e.chave];
      for (let n = 1; !l.some(falta); n++) {
        const dias = fim.dias + n * passo;
        l.push({ a: fim.a, dias, nome: `${fim.nome}, repetição ${n}`, chave: `dia${dias}`, repeticao: true });
      }
      return l;
    },
    /* etapa em que o cliente está: último envio cujo dia já chegou ou que foi feito antes da hora */
    avisoAtual: (c) => KX.envios(c).filter((e) => e.dias <= -c.venc || c.enviados[e.chave]).pop()?.a || null,
    /* primeiro envio de hoje em diante que ainda não foi feito */
    proximoEnvio: (c) => KX.envios(c).find((e) => e.dias >= -c.venc && !c.enviados[e.chave]) || null,
    enviosDeHoje: () => KX.clientes.flatMap((c) => {
      const e = KX.proximoEnvio(c);
      return e && e.dias === -c.venc ? [{ c, e }] : [];
    }),
    por: (a) => `por ${KX.canais[a.canal].nome.replace(/^(E-|T)/, (x) => x.toLowerCase())}`,
    quando(dias) {
      if (dias === 0) return "No dia do vencimento";
      return `${KX.plural(Math.abs(dias), "dia", "dias")} ${dias < 0 ? "antes" : "depois"}`;
    },
    mensagem(a, c) {
      const troca = {
        nome: c.nome.split(" ")[0], valor: KX.reais(c.valor),
        vencimento: KX.diaMes(c.venc), atualizado: KX.reais(KX.encargos(c).total),
      };
      return a.texto.replace(/\{(\w+)\}/g, (tudo, k) => (Object.hasOwn(troca, k) ? troca[k] : tudo));
    },
    enviar(c, e) {
      if (!e) return;
      c.enviados[e.chave] = true;
      KX.recado(`Simulação: "${e.nome}" para ${c.nome}. Nada foi enviado de verdade.`);
    },
    /* o que a pessoa deve hoje, já com multa e juros: é o valor usado em todas as telas */
    devido: (c) => KX.encargos(c).total,
    soma: (lista) => lista.reduce((t, c) => t + KX.devido(c), 0),
    /* o número da unidade nunca se separa do bloco na quebra de linha */
    onde: (c) => KX.esc(`${c.local}, ${c.unidade.replace(/ /g, "\u00a0")}`),
    emAberto: () => KX.clientes.filter((c) => !c.pago),
  });
})();
