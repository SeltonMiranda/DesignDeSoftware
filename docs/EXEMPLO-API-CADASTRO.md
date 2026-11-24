# Demonstração da fatia vertical: cadastrar, consultar e listar encomendas

> Documento de apoio à implementação dos casos de uso de cadastro, consulta e listagem. Não substitui os diagramas definitivos e os requisitos do grupo.

## Requisitos implementados nesta fatia

- RF01 / RN01–RN06: cadastrar com dados obrigatórios, peso de 0 a 30 kg (limite inferior exclusivo), origem e destino diferentes, prioridade e código gerado pelo servidor.
- RF02: consulta por código; RF05 / RF06 / RN23–RN25: listagem com filtros combináveis, paginada e ordenada por prioridade (`GET /encomendas`); RF03 / RN15: movimentação inicial `AGUARDANDO_COLETA`, persistida juntamente com a encomenda.
- Locais: tabela `locais` populada por código (`seed/locais.seed.ts`); origem e destino são informados por id.
- Integração substituível: `INotificador` + `ConsoleNotificador`, com disparo após persistência, sem aguardar envio.
- Fluxo alternativo: cadastro inválido retorna HTTP 400; código inexistente retorna HTTP 404.

## Testar com PostgreSQL disponível

Siga `docs/BUILD.md` para preparar `.env`, instalar dependências e subir o servidor. Os locais são inseridos automaticamente na subida; para ver os ids disponíveis:

```bash
curl http://localhost:3000/locais
```

Cadastro (na raiz do repositório):

```bash
curl -i -X POST http://localhost:3000/encomendas \
  -H 'Content-Type: application/json' \
  -d '{
    "nomeRemetente": "Ana Silva",
    "localRemetenteId": 1,
    "nomeDestinatario": "João Souza",
    "localDestinatarioId": 5,
    "emailDestinatario": "joao@ufpr.br",
    "pesoKg": 2.5,
    "conteudo": "documento",
    "descricao": "Documentos de matrícula",
    "prioridade": "alta"
  }'
```

A resposta esperada é HTTP 201 com `codigoRastreio` e `situacao: AGUARDANDO_COLETA`. A mensagem `[NOTIFICAÇÃO SIMULADA]` aparece no terminal. Em seguida:

```bash
curl -i http://localhost:3000/encomendas/POL-CODIGO_GERADO
```

Substitua pelo código retornado no POST. O GET deve devolver a encomenda e o histórico inicial. Cadastros inválidos, ou com id de local inexistente, devem retornar HTTP 400. Consultas inexistentes devem retornar HTTP 404.

## Listagem (`GET /encomendas`)

```bash
curl -s "http://localhost:3000/encomendas"
curl -s "http://localhost:3000/encomendas?prioridade=alta&situacao=AGUARDANDO_COLETA"
curl -s "http://localhost:3000/encomendas?dataInicio=2026-11-01&dataFim=2026-11-30&pagina=2"
```

A resposta traz `itens`, `pagina`, `tamanhoPagina` (10), `total` e `totalPaginas`. Parâmetro inválido (por exemplo `prioridade=urgente`, `pagina=0` ou `dataInicio` posterior a `dataFim`) retorna HTTP 400. Um filtro sem resultados retorna HTTP 200 com `itens` vazio. O front-end em `client/` usa esta rota (ver `BUILD.md`).

## Limitações do recorte

- O caso de uso menciona autenticação como pré-condição, mas a decisão vigente do grupo é um **usuário geral sem login obrigatório**. Não foi implementada autenticação.
- Os diagramas em `docs/diagramas/` foram atualizados para refletir o código (`Package`, `SolicitarEntregaService`, `PackageController`).
- O histórico inicial é persistido como JSONB na mesma linha da encomenda, suficiente para a fatia de cadastro. Antes de implementar mudanças de estado, avaliar uma tabela própria de movimentações para atender à imutabilidade/auditoria a longo prazo.
- Este recorte ainda não implementa atualizações de estado, edição, cancelamento, auditoria de finalização ou envio real de e-mails. Isso não deve ser confundido com os dez RFs integralmente implementados.
