/* Documentos do cliente: anexar, abrir e tirar, dentro do card.
   Nada é enviado: eles ficam na memória desta página e somem ao recarregar. */
"use strict";
(() => {
  const { $, ic, esc } = KX;
  const MAX = 20, MEGAS = 20;
  /* os arquivos aceitos: o nome do tipo, o formato e como abre. O formato sai do fim do nome do arquivo,
     e não do que ele diz ser: assim nenhum anexo consegue abrir como página */
  const office = "application/vnd.openxmlformats-officedocument.", livre = "application/vnd.oasis.opendocument.";
  const TIPOS = {
    pdf: ["PDF", "application/pdf", "aba"], txt: ["Texto", "text/plain", "aba"],
    jpg: ["Foto", "image/jpeg", "foto"], jpeg: ["Foto", "image/jpeg", "foto"], png: ["Foto", "image/png", "foto"], webp: ["Foto", "image/webp", "foto"], heic: ["Foto", "image/heic", "baixa"],
    doc: ["Word", "application/msword", "baixa"], docx: ["Word", `${office}wordprocessingml.document`, "baixa"], odt: ["Texto", `${livre}text`, "baixa"],
    xls: ["Excel", "application/vnd.ms-excel", "baixa"], xlsx: ["Excel", `${office}spreadsheetml.sheet`, "baixa"], ods: ["Planilha", `${livre}spreadsheet`, "baixa"], csv: ["Planilha", "text/csv", "baixa"],
  };
  let seq = 0;

  const tamanho = (b) => (b < 1e6 ? `${Math.max(1, Math.round(b / 1e3))} KB` : `${(b / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`);

  /* junta os arquivos ao cliente e devolve o que avisar quando algum não entra */
  KX.anexa = (c, arquivos) => {
    const docs = (c.docs ??= []), fora = { tipo: [], vazio: [], peso: [], igual: [], cheio: 0 };
    for (const a of arquivos) {
      const fim = a.name.includes(".") ? a.name.split(".").pop().toLowerCase() : "", t = Object.hasOwn(TIPOS, fim) && TIPOS[fim];
      if (!t) fora.tipo.push(a.name);
      else if (!a.size) fora.vazio.push(a.name);
      else if (a.size > MEGAS * 1e6) fora.peso.push(a.name);
      else if (docs.some((d) => d.nome === a.name && d.bytes === a.size)) fora.igual.push(a.name);
      else if (docs.length >= MAX) fora.cheio++;
      else docs.push({ id: `d${seq++}`, nome: a.name, bytes: a.size, tipo: t[0], abre: t[2], src: URL.createObjectURL(new Blob([a], { type: t[1] })) });
    }
    const diz = (l, um, varios) => (l.length === 1 ? `"${l[0]}" ${um}` : l.length ? `${l.length} arquivos ${varios}` : "");
    return [
      diz(fora.tipo, "não é um tipo aceito.", "não são de um tipo aceito."), diz(fora.vazio, "está vazio.", "estão vazios."), diz(fora.peso, `passa de ${MEGAS} MB.`, `passam de ${MEGAS} MB.`),
      diz(fora.igual, "já está anexado.", "já estão anexados."), fora.cheio ? `Cada cliente aceita até ${MAX} documentos.` : "",
    ].filter(Boolean).join(" ");
  };

  KX.listaDocs = (c, aviso) => {
    const docs = c.docs || [];
    return `${docs.length ? `<ul class="docs">${docs.map((d) => {
      const dentro = `${ic(d.tipo === "Foto" ? "image" : "file-earmark-text")}<span><span class="doc-nome">${esc(d.nome)}</span><small>${d.tipo}, ${tamanho(d.bytes)}</small></span>`;
      return `<li class="doc">${d.abre === "foto" ? `<button type="button" class="doc-abre" data-k="d-${d.id}" data-ver-doc="${d.id}">${dentro}</button>`
        : `<a class="doc-abre" data-k="d-${d.id}" href="${d.src}" ${d.abre === "aba" ? `target="_blank" rel="noopener"` : `download="${esc(d.nome)}"`}>${dentro}</a>`}
        <button type="button" class="doc-tira" data-k="dt-${d.id}" data-tira-doc="${d.id}" title="Tirar documento" aria-label="Tirar ${esc(d.nome)}">${ic("trash3")}</button></li>`;
    }).join("")}</ul>` : ""}
      ${docs.length < MAX ? `<button type="button" class="doc-mais" data-k="anexa" data-anexa>${ic("paperclip")}<span>${docs.length ? "Anexar outro" : "Anexar documento"}</span></button>` : ""}
      <p class="fotos-aviso" role="status">${esc(aviso)}</p>
      ${docs.length ? "" : `<p class="nota">PDF, foto, Word ou Excel, até ${MEGAS} MB cada.</p>`}`;
  };

  KX.verDoc = (c, id) => {
    const fotos = c.docs.filter((d) => d.abre === "foto");
    KX.verFotos(fotos, fotos.findIndex((d) => d.id === id), $("#ficha"));
  };

  /* escolher pelo botão, arrastar até o card ou colar com Ctrl+V */
  KX.ligaDocs = (recebe) => {
    const janela = $("#ficha"), escolhe = $("#escolhe-docs");
    escolhe.accept = Object.keys(TIPOS).map((t) => `.${t}`).join();
    escolhe.addEventListener("change", () => { const l = [...escolhe.files]; escolhe.value = ""; if (l.length) recebe(l); });
    const temArquivo = (e) => e.dataTransfer?.types.includes("Files");
    janela.addEventListener("dragover", (e) => { if (temArquivo(e)) { e.preventDefault(); janela.classList.add("soltando"); } });
    janela.addEventListener("dragleave", (e) => { if (!janela.contains(e.relatedTarget)) janela.classList.remove("soltando"); });
    janela.addEventListener("drop", (e) => {
      if (!temArquivo(e)) return;
      e.preventDefault();
      janela.classList.remove("soltando");
      if (e.dataTransfer.files.length) recebe([...e.dataTransfer.files]);
    });
    janela.addEventListener("paste", (e) => { if (e.clipboardData?.files.length) { e.preventDefault(); recebe([...e.clipboardData.files]); } });
  };
})();
