# Testes automatizados — cadastro, consulta e listagem de encomendas

Da pasta `server/`, execute:

```bash
npm ci
npm test
npm run typecheck
npm run build
```

Os testes de domínio e aplicação utilizam `node:test` e `tsx`, **sem PostgreSQL e sem Express**. Abrangem RF01, RF02 (consulta), RF05 (listagem: filtros, datas inclusivas, paginação e validação dos parâmetros), RN23–RN25, RN28 (locais), RF03 (movimentação inicial), RN01–RN06, RN11–RN15 e RNF03. A ordenação por prioridade (RF06) e os filtros em SQL ficam no repositório TypeORM e só são exercitados com PostgreSQL. Os testes de API e persistência real devem ser adicionados em ambiente com PostgreSQL.

> Os testes não substituem a demonstração integrada. Antes da entrega, testar também `POST /encomendas`, `GET /encomendas` e `GET /encomendas/:codigo` com o banco iniciado.
