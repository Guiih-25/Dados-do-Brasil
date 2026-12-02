# Dados do Brasil

Aplicação web responsiva e acessível que reúne consultas a dados públicos do Brasil em um só lugar. Ela consome duas APIs REST públicas, sem chave de acesso e sem servidor próprio: a **API de Localidades do IBGE** e a **BrasilAPI**.

## O que dá para fazer

| Seção | API | O que mostra |
| --- | --- | --- |
| Estados e municípios | IBGE | Mapa em grade dos 27 estados (colorido por região), selects encadeados de estado e município, filtro por nome, paginação da lista e ficha com microrregião, mesorregião e região imediata |
| Feriados | BrasilAPI | Feriados nacionais de qualquer ano entre 1900 e 2199, filtro por mês, próximo feriado e quantos caem de segunda a sexta |
| CEP | BrasilAPI | Rua, bairro, cidade e estado, com link para o local no mapa quando a API informa coordenadas |
| CNPJ | BrasilAPI | Nome, situação cadastral, atividade, porte, capital social e endereço. Os dígitos verificadores são validados antes da consulta (formato numérico e alfanumérico) |
| Bancos | BrasilAPI | Tabela de instituições com busca por nome, código ou ISPB |

## Como rodar localmente

O projeto usa módulos ES (`import` / `export`), e o navegador bloqueia módulos abertos direto do disco (`file://`). Por isso é preciso um servidor local simples. Escolha uma opção:

```bash
# Python (já vem instalado na maioria dos sistemas)
python -m http.server 5500

# ou Node.js
npx serve .
```

Depois abra `http://localhost:5500`. No VS Code, a extensão **Live Server** também funciona (botão "Go Live").

## Deploy (GitHub Pages)

1. Envie o código para o repositório (veja os comandos abaixo).
2. No GitHub, abra **Settings > Pages**.
3. Em **Build and deployment**, escolha **Deploy from a branch**, branch `main` e pasta `/ (root)`.
4. Salve. Em cerca de um minuto o site fica em `https://<usuario>.github.io/<repositorio>/`.

Todos os caminhos do projeto são relativos, então ele funciona no endereço com subpasta do GitHub Pages, na Netlify (arraste a pasta ou conecte o repositório) e na Vercel sem nenhuma configuração.

```bash
git init
git add .
git commit -m "feat: versão inicial do Dados do Brasil"
git branch -M main
git remote add origin https://github.com/Guiih-25/Dados-do-Brasil.git
git push -u origin main
```

## Estrutura

```
index.html            marcação semântica das cinco seções
css/style.css         variáveis, layout com Grid e Flexbox, responsivo (mobile-first)
js/main.js            navegação por hash e carregamento de cada seção na primeira visita
js/api.js             fetch com async/await, cache, tempo limite e mensagens de erro
js/ui.js              criação de elementos e estados de carregando, erro e vazio
js/utils.js           máscaras, validação de CNPJ, datas e formatação (sem DOM)
js/modules/*.js       um módulo por seção
assets/               logotipo e fontes (hospedadas no projeto)
```

## Requisitos do trabalho e onde estão

- **HTML5 semântico:** `header`, `nav`, `main`, `section`, `article`, `footer`, `form`, `table`, `dl`, `time` e `label` em todos os campos (`index.html`, `js/ui.js`).
- **CSS3:** Grid (mapa de estados, listas, fichas) e Flexbox (cabeçalho, navegação, estados), com ajustes para telas médias e largas (`css/style.css`).
- **JavaScript ES6+:** módulos, arrow functions, `async/await`, desestruturação, `Map`, optional chaining e manipulação do DOM sem `innerHTML` (todos os textos entram como nós de texto).
- **Consumo de API:** `fetch` com `async/await` em `js/api.js`. Erros tratados por tipo (rede, tempo esgotado, 404, 429, servidor), com botão "Tentar de novo" quando faz sentido. Cada consulta mostra um indicador de carregamento. Consultas antigas são canceladas com `AbortController`.
- **Acessibilidade:** contraste mínimo de 4,5:1 no texto, `alt` descritivo no logotipo, foco visível, navegação completa por teclado, link para pular ao conteúdo, regiões `aria-live` para carregamento, erros e resultados, e respeito a `prefers-reduced-motion`.

## Fontes e licenças

- [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) (títulos) e [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) (texto), ambas sob a SIL Open Font License 1.1. As licenças estão em `assets/fonts/`.
- Dados: [IBGE](https://servicodados.ibge.gov.br/api/docs/localidades) e [BrasilAPI](https://brasilapi.com.br/docs).
