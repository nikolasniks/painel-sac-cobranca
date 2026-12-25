/* Cadastro de cliente. Enquanto o painel é um exemplo, o cliente novo fica só na memória da página. */
"use strict";
(() => {
  const { $ } = KX;
  const numeros = (t) => t.replace(/\D/g, "");
  const PASSADO = -730, FUTURO = 1825; // dias aceitos no vencimento: 2 anos para trás e 5 para a frente
  const iso = (dias) => { const d = KX.data(dias); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

  /* cada leitor recebe o que foi digitado e devolve o valor já arrumado, ou null quando não dá para entender */
  const le = {
    fone(t) {
      let n = numeros(t).replace(/^0+/, "");
      if (n.length > 11 && n.startsWith("55")) n = n.slice(2);
      return /^[1-9]{2}(9\d{8}|[2-8]\d{7})$/.test(n) ? n.replace(/^(..)(.+)(....)$/, "($1) $2-$3") : null;
    },
    email: (t) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t) ? t.toLowerCase() : null),
    doc(t) {
      const n = numeros(t);
      if (n.length === 11) return n.replace(/(...)(...)(...)(..)/, "$1.$2.$3-$4");
      return n.length === 14 ? n.replace(/(..)(...)(...)(....)(..)/, "$1.$2.$3/$4-$5") : null;
    },
    /* aceita 612,40, 612.40, 1.612,40 e R$ 1612 */
    valor(t) {
      let n = t.replace(/[R$\s]/gi, "");
      if (n.includes(",")) n = n.replace(/\./g, "").replace(",", ".");
      else if (/^\d{1,3}(\.\d{3})+$/.test(n)) n = n.replace(/\./g, "");
      const v = /^\d+(\.\d{1,2})?$/.test(n) ? +n : 0;
      return v > 0 && v < 1e7 ? v : null;
    },
    venc(t) {
      const [a, m, d] = t.split("-").map(Number), dias = Math.round((new Date(a, m - 1, d) - KX.hoje) / 864e5);
      return dias >= PASSADO && dias <= FUTURO ? dias : null;
    },
  };
  const mostra = { fone: (v) => v, email: (v) => v, doc: (v) => v, valor: KX.reais };

  KX.ligaNovoCliente = () => {
    const modal = $("#novo-cliente"), form = $("#form-cliente"), campo = (id) => $(`#cl-${id}`);
    const texto = (id) => campo(id).value.trim().replace(/\s+/g, " ");
    let aberta = false, feito = null;

    const certo = (n) => n.classList.remove("is-invalid");
    const parcelas = () => { campo("parcelas").hidden = form.elements.tipo.value !== "proSoluto"; };
    const limpa = () => {
      form.reset();
      form.querySelectorAll(".is-invalid").forEach(certo);
      $("#cl-tipos").innerHTML = KX.escolhas("tipo", Object.entries(KX.tipos), "proSoluto");
      parcelas();
    };
    campo("venc").min = iso(PASSADO);
    campo("venc").max = iso(FUTURO);
    limpa();

    /* fechar sem querer não perde o que foi digitado: só Cancelar limpa */
    modal.addEventListener("click", (e) => { if (e.target.closest("[data-cancelar]")) modal.addEventListener("hidden.bs.modal", limpa, { once: true }); });
    modal.addEventListener("show.bs.modal", () => {
      $("#cl-locais").innerHTML = [...new Set(KX.clientes.map((c) => c.local))].sort().map((l) => `<option value="${KX.esc(l)}"></option>`).join("");
    });
    modal.addEventListener("shown.bs.modal", () => { aberta = true; campo("nome").focus(); });
    modal.addEventListener("hide.bs.modal", () => { aberta = false; });
    modal.addEventListener("hidden.bs.modal", () => {
      if (!feito) return;
      const c = feito;
      feito = null;
      limpa();
      KX.filtraClientes({});
      KX.atualizaTela();
      setTimeout(() => KX.destacaCliente(c.id)); // depois que a janela devolve o foco ao botão
    });

    form.addEventListener("input", (e) => {
      certo(e.target);
      if (e.target.id === "cl-email" && !campo("fone").value) certo(campo("fone"));
      if (e.target.closest("#cl-parcelas")) form.querySelectorAll("#cl-parcelas input").forEach(certo);
    });
    form.addEventListener("change", (e) => {
      const k = e.target.id.slice(3), v = mostra[k] && e.target.value.trim() && le[k](e.target.value.trim());
      if (v) e.target.value = mostra[k](v);
      if (e.target.name === "tipo") { parcelas(); if (!campo("parcelas").hidden) KX.aparece(campo("parcelas")); }
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!modal.classList.contains("show")) return; // segundo clique com a janela já fechando
      if (!aberta) { modal.addEventListener("shown.bs.modal", () => form.requestSubmit(), { once: true }); return; }
      const erros = [];
      const erra = (id, aviso) => { erros.push(campo(id)); if (aviso) $(`#cl-${id}-erro`).textContent = aviso; };
      const pega = (id, precisa) => {
        const t = texto(id), v = t && (le[id] ? le[id](t) : t);
        if (v === null || (precisa && t === "")) erra(id);
        return v === "" ? null : v;
      };
      form.querySelectorAll(".is-invalid").forEach(certo);
      const d = { nome: texto("nome"), doc: pega("doc"), fone: pega("fone"), email: pega("email"), local: texto("local"), unidade: pega("unidade", true), valor: pega("valor", true), venc: pega("venc", true) };
      const tipo = form.elements.tipo.value;
      if (!d.nome) erra("nome", "Coloque o nome do cliente.");
      if (texto("fone")) $("#cl-fone-erro").textContent = "Confira o número, com DDD.";
      else if (!texto("email")) erra("fone", "Coloque o WhatsApp ou o e-mail, para o bot saber por onde avisar.");
      if (!d.local) erra("local");
      let parcela = "Conta do mês";
      if (tipo === "proSoluto") {
        const [n, de] = [+campo("parcela").value, +campo("total").value];
        if (Number.isInteger(n) && Number.isInteger(de) && n >= 1 && de >= n && de <= 600) parcela = `${n} de ${de}`;
        else erros.push(campo("parcela"), campo("total"));
      }
      const igual = (a, b) => KX.semAcento(a) === KX.semAcento(b);
      d.local = KX.clientes.find((c) => igual(c.local, d.local))?.local || d.local;
      if (d.nome && d.unidade && KX.clientes.some((c) => c.tipo === tipo && igual(c.nome, d.nome) && igual(c.local, d.local) && igual(c.unidade, d.unidade))) erra("nome", "Esse cliente já está cadastrado com esse tipo de cobrança.");
      if (erros.length) {
        erros.forEach((n) => n.classList.add("is-invalid"));
        form.querySelector("input.is-invalid").focus();
        return;
      }
      const c = { id: KX.clientes.length, nome: d.nome, doc: d.doc, contato: { fone: d.fone, email: d.email }, local: d.local, unidade: d.unidade,
        tipo, valor: d.valor, venc: d.venc, parcela, pago: false, enviados: {}, novo: true };
      KX.clientes.push(c);
      feito = c;
      bootstrap.Modal.getOrCreateInstance(modal).hide();
      KX.recado(`Cadastro de ${c.nome} feito neste exemplo. Ele some ao recarregar a página.`, () => {
        if (KX.clientes.at(-1) !== c) return;
        KX.clientes.pop();
        feito = null;
        KX.fechaFicha();
        KX.atualizaTela();
        KX.recado(`Cadastro de ${c.nome} desfeito.`);
      });
    });
  };
})();
