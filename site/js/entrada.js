/* Tela de login. Por enquanto é só visual: o painel é um exemplo e a senha está à vista aqui.
   A de verdade será conferida no servidor local, nunca no navegador. */
"use strict";
(() => {
  const { $ } = KX;
  const ACESSO = { gmail: "00", senha: "00" }, CHAVE = "koex-dentro";
  /* lembra da entrada até fechar a aba; num navegador que não deixa guardar, pede de novo ao recarregar */
  const guarda = {
    tem() { try { return sessionStorage.getItem(CHAVE) === "1"; } catch { return false; } },
    poe() { try { sessionStorage.setItem(CHAVE, "1"); } catch { /* segue sem lembrar */ } },
    tira() { try { sessionStorage.removeItem(CHAVE); } catch { /* nada guardado */ } },
  };

  /* a logo desliza do meio da tela até o lugar dela no painel */
  function levaLogo(de) {
    const logo = $(".marca svg"), r = logo.getBoundingClientRect();
    logo.animate([{ transform: `translate(${de.left - r.left}px, ${de.top - r.top}px) scale(${de.width / r.width})`, transformOrigin: "0 0" }, { transform: "none", transformOrigin: "0 0" }],
      { duration: 760, easing: "cubic-bezier(.3, .1, .2, 1)" });
  }

  KX.entrada = (comeca) => {
    const raiz = document.documentElement, tela = $("#entrada");
    const libera = () => { delete raiz.dataset.fora; tela.remove(); };
    if (guarda.tem()) { libera(); comeca(); return; }

    const form = $("#form-entrada"), gmail = $("#en-gmail"), senha = $("#en-senha"), erro = $("#en-erro");
    document.title = "Entrar | Painel Koex";
    raiz.dataset.surge = "";
    if (matchMedia("(pointer: fine)").matches) gmail.focus({ preventScroll: true }); // no celular, abriria o teclado por cima da animação

    form.addEventListener("input", () => { erro.textContent = ""; gmail.classList.remove("is-invalid"); senha.classList.remove("is-invalid"); });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (tela.inert) return;
      if (gmail.value.trim().toLowerCase() !== ACESSO.gmail || senha.value !== ACESSO.senha) {
        const falta = !gmail.value.trim() ? gmail : !senha.value ? senha : null;
        erro.textContent = falta ? "Coloque o Gmail e a senha." : "Gmail ou senha incorretos.";
        for (const n of falta ? [falta] : [gmail, senha]) n.classList.add("is-invalid");
        KX.aparece(erro);
        (falta || senha).focus();
        if (!falta) senha.select();
        return;
      }
      guarda.poe();
      tela.inert = true;
      if (KX.calmo()) { libera(); comeca(); $("#conteudo").focus({ preventScroll: true }); return; }
      const some = [...form.children].filter((n) => !n.matches(".entrada-logo"))
        .map((n) => n.animate([{ opacity: getComputedStyle(n).opacity }, { opacity: 0 }], { duration: 340, easing: "ease-in-out", fill: "forwards" }));
      await Promise.allSettled(some.map((x) => x.finished));
      const logo = $(".entrada-logo svg").getBoundingClientRect();
      /* a logo vai primeiro, sozinha; o painel só aparece quando ela já está quase no lugar */
      raiz.dataset.chega = "";
      libera();
      levaLogo(logo);
      await new Promise((ok) => setTimeout(ok, 500));
      delete raiz.dataset.chega;
      comeca();
      $("#conteudo").focus({ preventScroll: true });
      KX.aparece($(".topo"));
      KX.aparece($(".exemplo"));
    });
  };

  /* sair apaga a tela devagar e volta ao login */
  KX.sair = async () => {
    guarda.tira();
    if (!KX.calmo()) await document.body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-in-out", fill: "forwards" }).finished;
    try { history.replaceState(null, "", location.pathname + location.search); } catch { /* volta para a mesma aba */ }
    location.reload();
  };
})();
