/* Modo claro ou escuro. Roda antes de a página aparecer, para ela já abrir na cor certa. */
"use strict";
window.KX = {};
(() => {
  const CHAVE = "koex-modo", raiz = document.documentElement;
  const pinta = (modo) => {
    raiz.dataset.bsTheme = modo;
    document.querySelector('meta[name="theme-color"]').content = modo === "light" ? "#C9C5C6" : "#201E1F";
  };
  let guardado = null;
  try { guardado = localStorage.getItem(CHAVE); } catch { /* sem lembrar, abre no escuro */ }
  if (guardado === "light") pinta("light");

  KX.modo = {
    atual: () => raiz.dataset.bsTheme,
    /* as cores de um modo se dissolvem nas do outro; "depois" ajusta a tela junto com a troca */
    troca(modo, depois) {
      if (modo === raiz.dataset.bsTheme) return;
      try { localStorage.setItem(CHAVE, modo); } catch { /* vale só até recarregar */ }
      const faz = () => { pinta(modo); depois(); };
      if (!document.startViewTransition || KX.calmo()) { faz(); return; }
      document.startViewTransition(faz).ready.catch(() => {}); // outra troca começou antes: tudo bem
    },
  };
})();
