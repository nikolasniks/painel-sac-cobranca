# Painel SAC e cobrança da Koex

Site para automatizar o SAC e acompanhar a cobrança dos clientes pelo ASAAS.

## Etapas

1. **Agora:** só a parte visual (GUI), com dados de exemplo.
2. **Depois:** o site recebe os dados do Obra Prima e do Google Drive. Isso exige login e um ambiente protegido: não pode rodar no GitHub Pages.
3. **No futuro:** o site e um banco de dados próprio ficam num servidor local.

O site fica na pasta `site/`, a única publicada no GitHub Pages.

## Telas

- **Login:** a entrada do painel. Por enquanto é só visual e não protege nada: o acesso de exemplo fica em `site/js/entrada.js`, que é público. A conferência de verdade virá com o servidor local.
- **Início:** total em aberto, avisos para enviar hoje, cobranças do mês, tempo de atraso, evolução e chamados com prazo mais perto.
- **Clientes:** tabela com busca, filtros, ordenação e cadastro. Cada linha abre um card com a cobrança (multa, juros), os avisos e os documentos do cliente (`site/js/documentos.js`). Os documentos ficam só na memória da página.
- **Avisos:** o fluxo que o bot vai seguir antes, no dia e depois do vencimento, com repetição até pagar ou chegar ao limite. Dá para arrastar, tirar e personalizar para cada cliente. `{boleto}` vira o link de pagamento, que por enquanto é um endereço inventado.
  O bot não envia aos domingos nem em feriados nacionais e do DF. Nesses dias, o aviso de antes do vencimento é adiantado e os outros esperam o próximo dia de envio (`envios`, em `site/js/nucleo.js`).
- **SAC:** chamados em cartões, que mudam de coluna quando são iniciados ou resolvidos. Cada chamado abre um card com os detalhes e aceita até 6 fotos (`site/js/fotos.js`). As fotos ficam só na memória da página.
  As fotos de exemplo em `site/img/exemplos/` foram desenhadas no computador; nenhuma é real.
- **Configurações:** bot (dias, feriados e horário), modo claro ou escuro, multa e juros, prazos do SAC e conexões.

O valor mostrado é sempre o devido hoje, já com multa e juros.

Tudo é simulação: nenhum aviso é enviado e as mudanças somem ao recarregar a página.

## Como está organizado

| Pasta | O que tem |
| --- | --- |
| `site/js/dados.js` | Os dados de exemplo (pessoas e valores inventados) |
| `site/js/` | Uma parte para cada tela, mais `nucleo.js` (contas e datas) e `app.js` (navegação) |
| `site/js/movimento.js` | O movimento padrão: o que sai some devagar e o que fica desliza até o lugar novo |
| `site/js/tema.js` | A troca entre claro e escuro |
| `site/css/tema.css` | As cores da marca sobre o Bootstrap, com os valores do modo escuro e do claro |
| `site/css/telas.css` | O que as telas têm em comum, em celular, tablet e computador. Os outros arquivos são de uma tela só |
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
