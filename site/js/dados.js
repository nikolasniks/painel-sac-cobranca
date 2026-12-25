/* Dados de exemplo: pessoas, empreendimentos e valores inventados.
   "venc" é o vencimento em dias a partir de hoje (negativo = já venceu). */
"use strict";
window.KX = {};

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
  proSoluto: { nome: "Pró-soluto", icone: "building" },
  agua: { nome: "Água", icone: "droplet" },
};

/* "dias" conta a partir do vencimento: negativo = antes, positivo = depois.
   Prazos, canais, multa e juros são sugestões de exemplo, ainda não decididas. */
KX.avisos = [
  { id: "pre", nome: "Pré-aviso", dias: -5, canal: "whatsapp", ligado: true,
    texto: "Olá, {nome}! Sua parcela de {valor} vence em {vencimento}. Se já pagou, pode desconsiderar esta mensagem." },
  { id: "aberto", nome: "Valor em aberto", dias: 1, canal: "whatsapp", ligado: true,
    texto: "Olá, {nome}. A parcela de {valor}, com vencimento em {vencimento}, consta em aberto. Precisa da segunda via do boleto?" },
  { id: "acordo", nome: "Renegociação", dias: 7, canal: "whatsapp", ligado: true,
    texto: "Olá, {nome}. Podemos ajudar a renegociar a parcela vencida em {vencimento}. Responda por aqui e montamos uma proposta com você." },
  { id: "juros", nome: "Multa e juros", dias: 15, canal: "email", ligado: true,
    texto: "Olá, {nome}. Com multa e juros, a parcela de {vencimento} está hoje em {atualizado}. Pagando logo, o valor para de aumentar." },
  { id: "ultimo", nome: "Último aviso", dias: 30, canal: "email", ligado: true,
    texto: "Olá, {nome}. A parcela de {vencimento} continua em aberto, no valor de {atualizado}. Fale com a gente antes que ela siga para negativação." },
];
KX.regras = { multa: 2, juros: 1 };

KX.canais = {
  whatsapp: { nome: "WhatsApp", icone: "chat-dots" },
  email: { nome: "E-mail", icone: "envelope" },
  sms: { nome: "SMS", icone: "send" },
  telefone: { nome: "Telefone", icone: "telephone" },
};

/* recebido nos cinco meses anteriores; o mês atual sai dos clientes marcados como pagos */
KX.historico = [6120, 6840, 6390, 7710, 7280];

KX.assuntos = {
  garantia: { nome: "Garantia", icone: "shield-check",
    palavras: ["infiltra", "vazamento", "rachadura", "trinca", "defeito", "piso", "azulejo", "garantia", "mofo"] },
  manutencao: { nome: "Manutenção", icone: "tools",
    palavras: ["portão", "lâmpada", "bomba", "limpeza", "manuten", "interfone", "jardim", "quebrad"] },
  empreendimento: { nome: "Empreendimento", icone: "building",
    palavras: ["entrega", "obra", "planta", "visita", "documento", "chave", "contrato", "escritura", "vaga"] },
};

KX.etapas = [
  { id: "novo", nome: "Novos", acao: "Iniciar", icone: "arrow-right" },
  { id: "andamento", nome: "Em andamento", acao: "Resolver", icone: "check-lg" },
  { id: "resolvido", nome: "Resolvidos", acao: "Reabrir", icone: "arrow-right" },
];

KX.chamados = [
  // texto, cliente, assunto, canal, etapa, aberto há (dias), prazo (dias)
  ["Infiltração no teto do banheiro", 2, "garantia", "email", "novo", 0, 2],
  ["Portão da garagem não fecha", 7, "manutencao", "telefone", "novo", 1, 0],
  ["Quando sai a escritura do imóvel?", 11, "empreendimento", "email", "novo", 1, 4],
  ["Piso da sala com peça solta", 5, "garantia", "telefone", "andamento", 4, 1],
  ["Interfone sem som", 16, "manutencao", "email", "andamento", 3, -1],
  ["Segunda via da planta", 9, "empreendimento", "email", "andamento", 2, 3],
  ["Trinca na parede externa", 20, "garantia", "telefone", "resolvido", 9, 0],
  ["Lâmpada do corredor queimada", 14, "manutencao", "telefone", "resolvido", 6, 0],
].map(([texto, cliente, assunto, canal, etapa, aberto, prazo], i) =>
  ({ id: "c" + i, texto, cliente, assunto, canal, etapa, aberto, prazo }));
