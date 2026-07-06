# ServeRest API - Automacao de Testes com Playwright

Projeto de automacao de testes de API para a plataforma ServeRest, utilizando Playwright Test com foco em cobertura funcional dos fluxos de usuarios, produtos e carrinhos.

## Objetivo

Validar os principais contratos da API ServeRest com cenarios de:
- CRUD de usuarios
- CRUD de produtos
- Fluxos de carrinhos (cadastro, listagem, busca, cancelamento)

A suite tambem gera evidencias de cada requisicao em formato de imagem (SVG) anexadas ao relatorio HTML do Playwright.

## Tecnologias

- Node.js
- Playwright Test
- Faker (`@faker-js/faker`)

## Pre-requisitos

- Node.js 18+ (recomendado)
- npm

## Instalacao

```bash
npm install
```

## Execucao dos testes

Rodar toda a suite:

```bash
npm test
```

Rodar suite de API (pasta `tests`):

```bash
npm run test:api
```

## Relatorio HTML

A configuracao atual gera:
- reporter de linha no terminal
- reporter HTML na pasta `playwright-report`

Abrir relatorio apos a execucao:

```bash
npm run report
```

## Estrutura do projeto

```text
serverest-project/
  tests/
    usuarios-api.spec.js
    produtos-api.spec.js
    carrinhos-api.spec.js
    helpers/
      api-helpers.js
      faker.js
  playwright.config.js
  package.json
  README.md
```

## Evidencias por requisicao

As evidencias sao geradas automaticamente no helper `tests/helpers/api-helpers.js` via `enableRequestScreenshots(...)`.

Para cada chamada HTTP, o teste anexa ao resultado:
- metodo e URL
- status code
- tempo de resposta
- headers (com token mascarado)
- payload de request
- payload de response

No relatorio HTML, esses anexos aparecem como imagens SVG por etapa de teste.

## Dados dinamicos com Faker

O helper `tests/helpers/faker.js` gera dados randomicos e validos para evitar colisao:
- usuario com email unico
- produto com nome unico
- `preco` como inteiro (contrato da API)
- `administrador` no formato string (`"true"`/`"false"`)

## Configuracao Playwright

Arquivo: `playwright.config.js`

Pontos principais:
- `baseURL`: `https://serverest.dev`
- `fullyParallel`: `false`
- timeout global de teste: `30000ms`
- timeout de expect: `5000ms`
- reporter HTML: pasta `playwright-report`

## Boas praticas adotadas

- Setup e cleanup defensivos para evitar dados orfaos
- Isolamento de dados de teste por execucao
- Validacao de tempo de resposta (`MAX_RESPONSE_TIME_MS`)
- Reuso de helpers para manter padrao entre suites

## Troubleshooting rapido

1. Erro de descoberta de testes (`No tests found`)
- Execute `npm run test:api` (script ja aponta para a pasta correta)

2. Falhas 400 em criacao de produto
- Verifique se o payload segue contrato (especialmente `preco` inteiro)

3. Falhas intermitentes em carrinhos
- O fluxo atual contem ajustes para estabilidade em cancelamento/recriacao

## Sugestoes de evolucao

- Adicionar pipeline CI (GitHub Actions) para execucao automatica
- Publicar artefatos do `playwright-report` em cada build
- Incluir testes de contrato (schema validation)
- Separar suites por tags (`@smoke`, `@regression`)
