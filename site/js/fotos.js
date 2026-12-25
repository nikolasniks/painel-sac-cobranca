/* Fotos dos chamados: escolher, arrastar ou colar; tirar; e ver grande.
   Nada é enviado: elas ficam na memória desta página e somem ao recarregar. */
"use strict";
(() => {
  const { $, ic, plural, pinta } = KX;
  const MAX = 6, LADO = 1600;
  let seq = 0, recebeEscolha = null;

  /* a foto é refeita em tamanho menor: fica leve e perde os dados escondidos nela, como o lugar onde foi tirada */
  async function prepara(arquivo) {
    const img = await createImageBitmap(arquivo), k = Math.min(1, LADO / Math.max(img.width, img.height));
    const tela = document.createElement("canvas"), g = tela.getContext("2d");
    tela.width = Math.max(1, Math.round(img.width * k));
    tela.height = Math.max(1, Math.round(img.height * k));
    g.fillStyle = "#fff"; // atrás de imagem transparente
    g.fillRect(0, 0, tela.width, tela.height);
    g.drawImage(img, 0, 0, tela.width, tela.height);
    img.close();
    const pronta = await new Promise((ok) => { tela.toBlob(ok, "image/jpeg", .85); });
    return { id: `f${seq++}`, src: URL.createObjectURL(pronta) };
  }

  /* o campo de fotos dentro de uma janela: serve para abrir o chamado e para os detalhes dele.
     mudou(lista, foto, lugar): avisa que entrou foto ou, com os dois últimos, que uma foi tirada */
  KX.campoFotos = (area, mudou) => {
    let lista = [], fila = Promise.resolve();
    const janela = area.closest(".modal");
    area.innerHTML = `<ul class="fotos"></ul><p class="fotos-aviso" role="status"></p>`;
    const grade = $(".fotos", area), aviso = $(".fotos-aviso", area);

    const desenha = () => pinta(grade, lista.map((f, i) => `<li class="foto" data-id="${f.id}">
        <button type="button" class="foto-ver" data-k="ver-${f.id}" data-ver-foto="${f.id}" aria-label="Ver foto ${i + 1} de ${lista.length}"><img src="${f.src}" alt="" draggable="false"></button>
        <button type="button" class="foto-tira" data-k="tira-${f.id}" data-tira-foto="${f.id}" aria-label="Tirar foto ${i + 1}">${ic("x-lg")}</button></li>`).join("")
      + (lista.length < MAX ? `<li class="foto${lista.length ? "" : " sozinha"}" data-k="${lista.length ? `mais${lista.length % 2}` : "primeira"}"><button type="button" class="foto-mais" data-k="mais-fotos" data-mais-fotos>${ic("camera")}<span>${lista.length ? "Mais fotos" : "Adicionar fotos"}</span></button></li>` : ""));
    const troca = (faz) => KX.comMovimento(grade, ".foto", () => { faz(); desenha(); });

    async function junta(minha, arquivos) {
      const cabem = arquivos.slice(0, MAX - minha.length), novas = [], ruins = [];
      const demora = setTimeout(() => { aviso.textContent = "Abrindo as fotos..."; }, 500);
      for (const a of cabem) {
        try { novas.push(await prepara(a)); } catch { ruins.push(a.name); }
      }
      clearTimeout(demora);
      const entra = () => minha.push(...novas);
      if (minha === lista) {
        if (novas.length) troca(entra);
        aviso.textContent = [
          ruins.length === 1 ? `Não deu para abrir "${ruins[0]}". Escolha uma foto.` : ruins.length ? `Não deu para abrir ${ruins.length} arquivos. Escolha fotos.` : "",
          cabem.length < arquivos.length ? `Cada chamado aceita até ${MAX} fotos.` : "",
        ].filter(Boolean).join(" ");
      } else entra(); // a janela já mudou de chamado: a foto vai para o dela
      if (novas.length) mudou(minha);
    }
    const recebe = (arquivos) => {
      const l = [...arquivos], minha = lista;
      if (l.length) fila = fila.then(() => junta(minha, l));
    };

    area.addEventListener("click", (e) => {
      const b = e.target.closest("[data-mais-fotos],[data-ver-foto],[data-tira-foto]");
      if (!b) return;
      if ("maisFotos" in b.dataset) { recebeEscolha = recebe; $("#escolhe-fotos").click(); return; }
      const i = lista.findIndex((f) => f.id === (b.dataset.verFoto || b.dataset.tiraFoto));
      if (b.dataset.verFoto) { KX.verFotos(lista, i, janela); return; }
      const [foto] = lista.slice(i, i + 1);
      aviso.textContent = "";
      troca(() => lista.splice(i, 1));
      mudou(lista, foto, i);
    });
    /* no computador também dá para arrastar as fotos até a janela ou colar com Ctrl+V */
    const temArquivo = (e) => e.dataTransfer?.types.includes("Files");
    janela.addEventListener("dragover", (e) => { if (temArquivo(e)) { e.preventDefault(); area.classList.add("soltando"); } });
    janela.addEventListener("dragleave", (e) => { if (!janela.contains(e.relatedTarget)) area.classList.remove("soltando"); });
    janela.addEventListener("drop", (e) => {
      if (!temArquivo(e)) return;
      e.preventDefault();
      area.classList.remove("soltando");
      recebe(e.dataTransfer.files);
    });
    janela.addEventListener("paste", (e) => { if (e.clipboardData?.files.length) { e.preventDefault(); recebe(e.clipboardData.files); } });

    return {
      get lista() { return lista; },
      mostra(l) { lista = l; aviso.textContent = ""; desenha(); },
      devolve(l, foto, i) { if (l === lista) troca(() => l.splice(i, 0, foto)); else l.splice(i, 0, foto); },
    };
  };

  /* --- foto grande, por cima de tudo --- */
  let vendo = [], qual = 0, trocando = false, x0 = null, andou = false;
  const visor = () => $("#visor"), imagem = () => $("#visor img");
  const legenda = () => {
    $(".visor-conta").textContent = `${qual + 1} de ${vendo.length}`;
    imagem().alt = `Foto ${qual + 1} de ${plural(vendo.length, "foto", "fotos")} do chamado`;
  };

  KX.verFotos = (lista, i, janela) => {
    if (visor().open) return;
    vendo = lista;
    qual = i;
    janela.append(visor()); // dentro da janela aberta, para o foco poder entrar nela
    imagem().src = vendo[qual].src;
    legenda();
    $(".visor-barra").hidden = vendo.length < 2;
    visor().showModal();
    if (!KX.calmo()) visor().animate([{ opacity: 0 }, {}], { duration: 420, easing: "ease-in-out" });
  };
  async function fecha() {
    const v = visor();
    if (!v.open || v.dataset.fechando) return;
    v.dataset.fechando = "";
    const some = KX.calmo() ? null : v.animate([{}, { opacity: 0 }], { duration: 420, easing: "ease-in-out", fill: "forwards" });
    await some?.finished.catch(() => {});
    v.close();
    some?.cancel();
    delete v.dataset.fechando;
  }
  /* a foto some e só então a outra aparece */
  async function anda(passo) {
    if (vendo.length < 2) return;
    qual = (qual + passo + vendo.length) % vendo.length;
    legenda();
    if (KX.calmo()) { imagem().src = vendo[qual].src; return; }
    if (trocando) return; // a troca que já está acontecendo termina na última escolhida
    trocando = true;
    const img = imagem(), some = img.animate([{}, { opacity: 0 }], { duration: 200, easing: "ease-in-out", fill: "forwards" });
    await some.finished.catch(() => {});
    img.src = vendo[qual].src;
    await img.decode().catch(() => {});
    trocando = false;
    some.cancel();
    img.animate([{ opacity: 0 }, {}], { duration: 420, easing: "ease-out" });
  }

  KX.ligaFotos = () => {
    const v = visor(), escolhe = $("#escolhe-fotos");
    escolhe.addEventListener("change", () => { recebeEscolha?.([...escolhe.files]); escolhe.value = ""; });
    v.addEventListener("click", (e) => {
      const b = e.target.closest("[data-passo-foto],[data-fecha-foto]");
      if (b?.dataset.passoFoto) anda(+b.dataset.passoFoto);
      else if (b || (e.target !== imagem() && !e.target.closest(".visor-barra") && !andou)) fecha();
    });
    v.addEventListener("cancel", (e) => { e.preventDefault(); fecha(); });
    v.addEventListener("keydown", (e) => {
      e.stopPropagation(); // Esc fecha só a foto, não a janela de baixo
      if (e.key === "ArrowRight") anda(1);
      else if (e.key === "ArrowLeft") anda(-1);
    });
    /* no celular, passar o dedo para o lado troca a foto */
    v.addEventListener("pointerdown", (e) => { x0 = e.clientX; andou = false; });
    v.addEventListener("pointerup", (e) => {
      const d = x0 === null ? 0 : e.clientX - x0;
      x0 = null;
      if (Math.abs(d) > 45) { andou = true; anda(d < 0 ? 1 : -1); }
    });
    v.addEventListener("pointercancel", () => { x0 = null; });
  };
})();
