# Painel SAC e cobrança da Koex

Site para automatizar o SAC e acompanhar a cobrança dos clientes pelo ASAAS.

## Etapas

1. **Agora:** só a parte visual (GUI), com dados de exemplo.
2. **Depois:** o site recebe os dados do Obra Prima e do Google Drive. Isso exige login e um ambiente protegido: não pode rodar no GitHub Pages.
3. **No futuro:** o site e um banco de dados próprio ficam num servidor local.

O site fica na pasta `site/`, a única publicada no GitHub Pages.

## Telas

- **Início:** total em aberto, vencido, a vencer e pago; avisos para enviar hoje; vencimentos dos próximos 7 dias; chamados com prazo mais perto; recebido por mês.
- **Clientes:** tabela com busca, filtros e ordenação. Cada linha abre a ficha com multa, juros e histórico de avisos.
- **Avisos:** a sequência antes, no dia e depois do vencimento, com repetição até pagar; o texto de cada mensagem, multa e juros.
- **SAC:** chamados abertos e resolvidos, em lista por prazo.

O valor mostrado é sempre o devido hoje, já com multa e juros.

Tudo é simulação: nenhum aviso é enviado e as mudanças somem ao recarregar a página.

## Como está organizado

| Pasta | O que tem |
| --- | --- |
| `site/js/dados.js` | Os dados de exemplo (pessoas e valores inventados) |
| `site/js/` | Uma parte para cada tela, mais `nucleo.js` (contas e datas) e `app.js` (navegação) |
| `site/css/tema.css` | As cores da marca aplicadas sobre o Bootstrap |
| `site/css/telas.css` | A estrutura das telas em celular, tablet e computador |
| `site/css/animacoes.css` | Todas as animações |
| `site/vendor/` | Bootstrap 5.3.9 (MIT) e fonte Inter (OFL), guardados aqui para funcionar sem internet |

## Como usar

Abrir o site no computador:

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory site
```

Depois, acesse <http://localhost:8000>.

Todo envio para a branch `main` que muda `site/` publica o site de novo.

## Cuidados

- Este repositório é público. Não coloque aqui dados reais de clientes, chaves nem senhas. Nas telas, use só dados de exemplo.
- Uma página do GitHub Pages pode ser aberta por qualquer pessoa que tenha o link.

Ao mudar um arquivo de `css/` ou `js/`, aumente o número em `?v=` no `index.html`, para o navegador de quem já abriu o site buscar a versão nova.
