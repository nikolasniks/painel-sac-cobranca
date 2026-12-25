/* Dados de exemplo: pessoas, empreendimentos e valores inventados.
   "venc" é o vencimento em dias a partir de hoje (negativo = já venceu). */
"use strict";

KX.clientes = [
  // nome, empreendimento, unidade, tipo, valor, venc, parcela, pago
  ["Adriana Teles", "Residencial Aurora", "Bloco A, 102", "proSoluto", 612.40, -34, "9 de 36", false],
  ["Bruno Sampaio", "Residencial Ipê", "Casa 14", "agua", 88.70, -19, "Conta do mês", false],
  ["Carla Nogueira", "Residencial Aurora", "Bloco C, 304", "proSoluto", 548.00, -15, "12 de 36", false],
  ["Daniel Freitas", "Residencial Cerrado", "Bloco 2, 201", "proSoluto", 487.90, -11, "4 de 24", false],
  ["Elisa Moura", "Residencial Ipê", "Casa 07", "agua", 94.15, -7, "Conta do mês", false],
  ["Fábio Rezende", "Residencial Aurora", "Bloco B, 203", "proSoluto", 701.25, -7, "21 de 48", false],
  ["Gabriela Pires", "Residencial Cerrado", "Bloco 1, 104", "agua", 76.30, -4, "Conta do mês", false],
  ["Heitor Campos", "Residencial Ipê", "Casa 22", "proSoluto", 530.00, -1, "7 de 36", false],
  ["Iara Batista", "Residencial Aurora", "Bloco A, 301", "agua", 102.60, -1, "Conta do mês", false],
  ["João Vidal", "Residencial Cerrado", "Bloco 3, 102", "proSoluto", 498.50, 0, "15 de 24", false],
  ["Kátia Dornelas", "Residencial Ipê", "Casa 03", "agua", 81.90, 0, "Conta do mês", false],
  ["Leandro Porto", "Residencial Aurora", "Bloco B, 401", "proSoluto", 655.00, 1, "2 de 48", false],
  ["Marina Falcão", "Residencial Cerrado", "Bloco 2, 303", "agua", 90.45, 2, "Conta do mês", false],
  ["Nelson Arruda", "Residencial Ipê", "Casa 18", "proSoluto", 512.75, 3, "30 de 36", false],
  ["Olívia Serpa", "Residencial Aurora", "Bloco C, 102", "agua", 97.20, 5, "Conta do mês", false],
  ["Paulo Quintela", "Residencial Cerrado", "Bloco 1, 402", "proSoluto", 576.10, 5, "11 de 24", false],
  ["Renata Lobo", "Residencial Ipê", "Casa 11", "proSoluto", 540.00, 6, "18 de 36", false],
  ["Sérgio Maia", "Residencial Aurora", "Bloco A, 204", "agua", 85.35, 9, "Conta do mês", false],
  ["Tânia Brito", "Residencial Cerrado", "Bloco 3, 301", "proSoluto", 602.80, -3, "8 de 24", true],
  ["Ubiratan Leal", "Residencial Ipê", "Casa 25", "agua", 79.60, -5, "Conta do mês", true],
  ["Vera Coutinho", "Residencial Aurora", "Bloco B, 104", "proSoluto", 668.00, -8, "26 de 48", true],
  ["William Teixeira", "Residencial Cerrado", "Bloco 2, 104", "proSoluto", 495.20, -10, "19 de 24", true],
  ["Yasmin Prado", "Residencial Ipê", "Casa 09", "agua", 91.10, -12, "Conta do mês", true],
  ["Zilda Marques", "Residencial Aurora", "Bloco C, 201", "proSoluto", 589.90, -2, "33 de 36", true],
].map(([nome, local, unidade, tipo, valor, venc, parcela, pago], id) =>
  ({ id, nome, local, unidade, tipo, valor, venc, parcela, pago, enviados: {} }));

KX.tipos = {
  proSoluto: { nome: "Pró-soluto" },
  agua: { nome: "Água" },
};

/* "dias" conta a partir do vencimento: negativo = antes, positivo = depois.
   Prazos, canais, multa e juros são sugestões de exemplo, ainda não decididas. */
KX.avisos = [
  ["pre", "Pré-aviso", -7, "whatsapp", "Olá, {nome}! Sua parcela de {valor} vence em {vencimento}. Já deixe separado para não esquecer. Boleto ou Pix: {boleto}"],
  ["lembrete", "Lembrete", -3, "whatsapp", "{nome}, a parcela de {valor} vence em {vencimento}. Para pagar agora, por boleto ou Pix: {boleto}"],
  ["evite", "Evite multa e juros", -1, "whatsapp", "{nome}, sua parcela de {valor} vence em {vencimento}. Pague até lá e evite multa e juros. Boleto ou Pix: {boleto}"],
  ["hoje", "Vence hoje", 0, "whatsapp", "{nome}, o vencimento da sua parcela de {valor} é {vencimento}. Pague hoje e evite multa e juros. Boleto ou Pix: {boleto}"],
  ["aberto", "Valor em aberto", 1, "whatsapp", "{nome}, você tem {atualizado} em aberto, com vencimento em {vencimento}. Regularize hoje para o valor não aumentar. Boleto ou Pix: {boleto}"],
  ["regularize", "Regularize", 3, "whatsapp", "{nome}, ainda não recebemos a parcela de {vencimento}. O valor hoje é {atualizado}. Regularize ou responda por aqui. Boleto ou Pix: {boleto}"],
  ["acordo", "Renegociação", 7, "whatsapp", "{nome}, a parcela de {vencimento} continua em aberto. Renegocie com a gente: responda por aqui e montamos uma proposta. Se preferir pagar agora: {boleto}"],
  ["juros", "Multa e juros", 15, "email", "{nome}, com multa e juros a sua parcela já está em {atualizado}, e aumenta a cada dia. Regularize o quanto antes. Boleto ou Pix: {boleto}"],
  ["cobranca", "Nova cobrança", 22, "whatsapp", "{nome}, seguimos sem o pagamento da parcela de {vencimento}, hoje em {atualizado}. Precisamos de uma resposta sua. Boleto ou Pix: {boleto}"],
  ["negativacao", "Aviso de negativação", 30, "email", "{nome}, a parcela de {vencimento} está em {atualizado}. Sem pagamento ou acordo, ela segue para negativação. Fale com a gente ou pague por aqui: {boleto}"],
].map(([id, nome, dias, canal, texto]) => ({ id, nome, dias, canal, texto, ligado: true }));
KX.regras = { multa: 2, juros: 1 };

/* O fluxo do bot. Quem não tem um próprio (cliente.fluxo) segue o padrão.
   "repete": depois do último aviso, cobra de novo a cada tantos dias até pagar (0 = não repete).
   "vezes": quantas repetições no máximo. "textoRepete": a mensagem delas, que não fala em negativação.
   "repeteEm": por onde a repetição sai; cada uma vai por todos os meios da lista.
   "resposta": quando o cliente responde, "para" os avisos ou "segue" avisando; nos dois casos abre chamado. */
KX.padrao = {
  avisos: KX.avisos, repete: 3, vezes: 10, repeteEm: ["whatsapp", "email"], resposta: "para",
  textoRepete: "{nome}, a parcela de {vencimento} continua em aberto. O valor hoje é {atualizado}. Já pagou ou quer negociar? Responda por aqui. Boleto ou Pix: {boleto}",
};
KX.copiaFluxo = (f) => ({ ...f, repeteEm: [...f.repeteEm], avisos: f.avisos.map((a) => ({ ...a })) });
/* dias da semana em que o bot envia (0 = domingo) e se ele para nos feriados: as datas de todos os avisos seguem isso.
   As horas, por enquanto, só aparecem nas Configurações. */
KX.bot = { pausado: false, dias: [1, 2, 3, 4, 5, 6], semFeriado: true, das: 8, ate: 18 };

/* dois clientes de exemplo com fluxo próprio */
for (const [id, ficam, repete] of [[3, ["hoje", "aberto", "acordo", "juros"], 7], [15, ["lembrete", "hoje", "aberto", "regularize", "acordo", "negativacao"], 2]]) {
  const f = KX.copiaFluxo(KX.padrao);
  KX.clientes[id].fluxo = { ...f, avisos: f.avisos.filter((a) => ficam.includes(a.id)), repete };
}

KX.canais = {
  whatsapp: { nome: "WhatsApp", icone: "whatsapp" },
  email: { nome: "E-mail", icone: "envelope" },
  sms: { nome: "SMS", icone: "chat-left-text" },
  telefone: { nome: "Telefone", icone: "telephone" },
};

/* onze meses anteriores, valores inventados; o mês atual sai da lista de clientes */
KX.historico = [5210, 5480, 5130, 5890, 6350, 5940, 6120, 6840, 6390, 7710, 7280]; // recebido no mês
KX.atrasos = [2140, 2480, 3360, 2890, 2310, 2760, 4120, 3540, 2980, 3890, 2650]; // vencido e não pago no fim do mês

/* "prazo": dias para resolver um chamado novo */
KX.assuntos = {
  garantia: { nome: "Garantia", icone: "shield-check", prazo: 3,
    palavras: ["infiltra", "vazamento", "rachadura", "trinca", "defeito", "piso", "azulejo", "garantia", "mofo"] },
  manutencao: { nome: "Manutenção", icone: "tools", prazo: 3,
    palavras: ["portão", "lâmpada", "bomba", "limpeza", "manuten", "interfone", "jardim", "quebrad"] },
  empreendimento: { nome: "Empreendimento", icone: "building", prazo: 3,
    palavras: ["entrega", "obra", "planta", "visita", "documento", "chave", "contrato", "escritura", "vaga"] },
};

KX.etapas = [
  { id: "novo", nome: "Novos", um: "Novo", icone: "headset", acao: "Iniciar" },
  { id: "andamento", nome: "Em andamento", um: "Em andamento", icone: "tools", acao: "Resolver" },
  { id: "resolvido", nome: "Resolvidos", um: "Resolvido", icone: "check-lg", acao: "Reabrir" },
];

KX.chamados = [
  // texto, cliente, assunto, canal, etapa, aberto há (dias), prazo (dias), fotos (desenhadas no computador, nenhuma é real)
  ["Infiltração no teto do banheiro", 2, "garantia", "email", "novo", 0, 2, ["img/exemplos/infiltracao-1.jpg", "img/exemplos/infiltracao-2.jpg"]],
  ["Portão da garagem não fecha", 7, "manutencao", "telefone", "novo", 1, 0],
  ["Quando sai a escritura do imóvel?", 11, "empreendimento", "email", "novo", 1, 4],
  ["Piso da sala com peça solta", 5, "garantia", "telefone", "andamento", 4, 1, ["img/exemplos/piso-1.jpg"]],
  ["Interfone sem som", 16, "manutencao", "email", "andamento", 3, -1],
  ["Segunda via da planta", 9, "empreendimento", "email", "andamento", 2, 3],
  ["Trinca na parede externa", 20, "garantia", "telefone", "resolvido", 9, 0, ["img/exemplos/trinca-1.jpg", "img/exemplos/trinca-2.jpg"]],
  ["Lâmpada do corredor queimada", 14, "manutencao", "telefone", "resolvido", 6, 0],
].map(([texto, cliente, assunto, canal, etapa, aberto, prazo, fotos = []], i) =>
  ({ id: "c" + i, texto, cliente, assunto, canal, etapa, aberto, prazo, fotos: fotos.map((src, n) => ({ id: `c${i}-${n}`, src })) }));
