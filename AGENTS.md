# Instruções para agentes de IA

Vale para qualquer agente que mexa neste repositório, inclusive as execuções automáticas do Studio.

## Site no GitHub Pages

- O site do repositório é estático e fica no GitHub Pages, que publica o conteúdo da pasta `/docs` da branch `main`. O que estiver fora de `/docs` não vai para o ar.
- Endereço: https://alanleite.github.io/quatilo-test-3/. O site é servido sob `/quatilo-test-3/`, então use caminhos relativos em `src`, `href`, `import` e `fetch` (ex.: `./app.js`, `dados.json`). Caminhos que começam com `/` apontam para fora do site e quebram.
- Não há etapa de build nem servidor no ar. Publicar é fazer merge na `main`: o Pages serve `/docs` como os arquivos estão commitados. Não crie um build que gere `/docs` sem que o resultado esteja no commit.
- O Pages está configurado no modo de publicação por branch, que passa `/docs` pelo Jekyll: arquivos e pastas que começam com `_` são ignorados, a menos que exista `docs/.nojekyll`.

## Código Bun da raiz

- Na raiz há uma API de notas em memória feita com Bun (`src/`: `/health`, `/notes` e a busca `/notes/search` com token de integrador), com testes em `test/`.
- Esse código não é publicado pelo Pages: as rotas dele não existem no site, e uma página em `/docs` não pode depender delas.
- Mantenha os testes existentes passando (`bun test`).
