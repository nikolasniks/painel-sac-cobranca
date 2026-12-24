# Painel SAC e cobrança

Site para automatizar o SAC e acompanhar a cobrança dos clientes pelo ASAAS.

## Etapas

1. **Agora:** só a parte visual (GUI), com dados de exemplo.
2. **Depois:** o site recebe os dados do Obra Prima e do Google Drive. Isso exige login e um ambiente protegido: não pode rodar no GitHub Pages.
3. **No futuro:** o site e um banco de dados próprio ficam num servidor local.

O site fica na pasta `site/`, a única publicada no GitHub Pages.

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
