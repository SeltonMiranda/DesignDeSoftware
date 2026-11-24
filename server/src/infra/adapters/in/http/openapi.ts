/**
 * Especificação OpenAPI 3 da API. Mantida à mão, junto ao adaptador HTTP;
 * deve acompanhar `docs/arquitetura.md` e as regras de negócio (RFxx / RNxx).
 */
const erro = {
    type: 'object',
    required: ['erro'],
    properties: { erro: { type: 'string', example: 'Mensagem descrevendo o problema.' } },
} as const;

const resposta = (descricao: string, exemplo: string) => ({
    description: descricao,
    content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' }, example: { erro: exemplo } } },
});

export const openapi = {
    openapi: '3.0.3',
    info: {
        title: 'Entregas internas — UFPR',
        version: '1.0.0',
        description:
            'API do sistema de gestão de entregas internas do campus. Não há autenticação: qualquer usuário pode usar qualquer rota.',
    },
    tags: [
        { name: 'Encomendas', description: 'Cadastro, listagem e consulta de encomendas' },
        { name: 'Locais', description: 'Locais (campus, prédio e sala) usados como origem e destino' },
    ],
    paths: {
        '/encomendas': {
            post: {
                tags: ['Encomendas'],
                summary: 'Cadastrar encomenda (RF01)',
                description:
                    'Cria a encomenda na situação `AGUARDANDO_COLETA` com a primeira movimentação (RF03) e dispara a notificação simulada (RF10). O código de rastreio é gerado pelo sistema (RN05).',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: { $ref: '#/components/schemas/NovaEncomenda' },
                            example: {
                                nomeRemetente: 'Ana Souza',
                                localRemetenteId: 1,
                                nomeDestinatario: 'Bruno Lima',
                                localDestinatarioId: 5,
                                emailDestinatario: 'bruno@ufpr.br',
                                pesoKg: 2.5,
                                conteudo: 'documento',
                                prioridade: 'alta',
                                descricao: 'Processo 123/2026',
                            },
                        },
                    },
                },
                responses: {
                    '201': {
                        description: 'Encomenda cadastrada',
                        content: { 'application/json': { schema: { $ref: '#/components/schemas/EncomendaCadastrada' } } },
                    },
                    '400': resposta(
                        'Dados inválidos, inclusive local de origem ou destino inexistente (RN28)',
                        'Origem e destino devem ser diferentes.',
                    ),
                    '500': resposta('Falha inesperada', 'Não foi possível cadastrar a encomenda.'),
                },
            },
            get: {
                tags: ['Encomendas'],
                summary: 'Listar encomendas (RF05, RF06)',
                description:
                    'Lista paginada (10 por página, RN25), ordenada por prioridade (alta > média > baixa) e, em empate, da mais antiga para a mais recente (RN06, RN07). Todos os filtros são opcionais e combináveis (RN24). Os dias dos filtros de data são contados no fuso UTC−03:00.',
                parameters: [
                    {
                        name: 'prioridade',
                        in: 'query',
                        schema: { $ref: '#/components/schemas/Prioridade' },
                    },
                    {
                        name: 'situacao',
                        in: 'query',
                        schema: { $ref: '#/components/schemas/Situacao' },
                    },
                    {
                        name: 'dataInicio',
                        in: 'query',
                        description: 'Data de criação mínima (inclusiva), `AAAA-MM-DD`.',
                        schema: { type: 'string', format: 'date', example: '2026-11-01' },
                    },
                    {
                        name: 'dataFim',
                        in: 'query',
                        description: 'Data de criação máxima (inclusiva), `AAAA-MM-DD`. Não pode ser anterior a `dataInicio`.',
                        schema: { type: 'string', format: 'date', example: '2026-11-30' },
                    },
                    {
                        name: 'pagina',
                        in: 'query',
                        description: 'Número da página, a partir de 1.',
                        schema: { type: 'integer', minimum: 1, default: 1 },
                    },
                ],
                responses: {
                    '200': {
                        description: 'Página de resultados (`itens` vazio quando nada atende ao filtro)',
                        content: { 'application/json': { schema: { $ref: '#/components/schemas/PaginaEncomendas' } } },
                    },
                    '400': resposta('Parâmetro inválido', 'Prioridade deve ser baixa, media, alta.'),
                    '500': resposta('Falha inesperada', 'Não foi possível listar as encomendas.'),
                },
            },
        },
        '/encomendas/{codigo}': {
            get: {
                tags: ['Encomendas'],
                summary: 'Consultar encomenda pelo código de rastreio (RF02, RF03)',
                parameters: [
                    {
                        name: 'codigo',
                        in: 'path',
                        required: true,
                        schema: { type: 'string', example: 'POL-7F3A9C21B04E' },
                    },
                ],
                responses: {
                    '200': {
                        description: 'Encomenda com locais e histórico de movimentação',
                        content: { 'application/json': { schema: { $ref: '#/components/schemas/DetalheEncomenda' } } },
                    },
                    '404': resposta('Encomenda não encontrada', 'Encomenda não encontrada.'),
                    '500': resposta('Falha inesperada', 'Não foi possível consultar a encomenda.'),
                },
            },
        },
        '/locais': {
            get: {
                tags: ['Locais'],
                summary: 'Listar locais cadastrados',
                responses: {
                    '200': {
                        description: 'Locais disponíveis como origem e destino',
                        content: {
                            'application/json': {
                                schema: { type: 'array', items: { $ref: '#/components/schemas/Local' } },
                            },
                        },
                    },
                    '500': resposta('Falha inesperada', 'Não foi possível listar os locais.'),
                },
            },
        },
    },
    components: {
        schemas: {
            Erro: erro,
            Prioridade: { type: 'string', enum: ['baixa', 'media', 'alta'] },
            Situacao: { type: 'string', enum: ['AGUARDANDO_COLETA', 'EM_TRANSITO', 'ENTREGUE', 'CANCELADA'] },
            Local: {
                type: 'object',
                properties: {
                    id: { type: 'integer', example: 1 },
                    campus: { type: 'string', example: 'Politécnico' },
                    predio: { type: 'string', example: 'Departamento de Informática' },
                    sala: { type: 'string', example: 'Secretaria' },
                },
            },
            NovaEncomenda: {
                type: 'object',
                required: [
                    'nomeRemetente',
                    'localRemetenteId',
                    'nomeDestinatario',
                    'localDestinatarioId',
                    'emailDestinatario',
                    'pesoKg',
                    'conteudo',
                    'prioridade',
                ],
                properties: {
                    nomeRemetente: { type: 'string', maxLength: 120 },
                    localRemetenteId: { type: 'integer', minimum: 1, description: 'Id de um local (`GET /locais`).' },
                    nomeDestinatario: { type: 'string', maxLength: 120 },
                    localDestinatarioId: {
                        type: 'integer',
                        minimum: 1,
                        description: 'Id de um local, diferente do de origem (RN04).',
                    },
                    emailDestinatario: { type: 'string', format: 'email' },
                    pesoKg: { type: 'number', exclusiveMinimum: true, minimum: 0, maximum: 30 },
                    conteudo: { type: 'string', enum: ['documento', 'volume'] },
                    prioridade: { $ref: '#/components/schemas/Prioridade' },
                    descricao: {
                        type: 'string',
                        maxLength: 255,
                        description: 'Opcional. Se omitida, usa-se o valor de `conteudo` (RN01).',
                    },
                },
            },
            EncomendaCadastrada: {
                type: 'object',
                properties: {
                    codigoRastreio: { type: 'string', example: 'POL-7F3A9C21B04E' },
                    situacao: { $ref: '#/components/schemas/Situacao' },
                    criadoEm: { type: 'string', format: 'date-time' },
                },
            },
            ResumoEncomenda: {
                type: 'object',
                properties: {
                    codigoRastreio: { type: 'string', example: 'POL-7F3A9C21B04E' },
                    situacao: { $ref: '#/components/schemas/Situacao' },
                    prioridade: { $ref: '#/components/schemas/Prioridade' },
                    nomeRemetente: { type: 'string' },
                    nomeDestinatario: { type: 'string' },
                    criadoEm: { type: 'string', format: 'date-time' },
                    atualizadoEm: { type: 'string', format: 'date-time' },
                },
            },
            PaginaEncomendas: {
                type: 'object',
                properties: {
                    itens: { type: 'array', items: { $ref: '#/components/schemas/ResumoEncomenda' } },
                    pagina: { type: 'integer', example: 1 },
                    tamanhoPagina: { type: 'integer', example: 10 },
                    total: { type: 'integer', description: 'Total que atende ao filtro, em todas as páginas.', example: 13 },
                    totalPaginas: { type: 'integer', example: 2 },
                },
            },
            Movimentacao: {
                type: 'object',
                properties: {
                    situacao: { $ref: '#/components/schemas/Situacao' },
                    ocorridoEm: { type: 'string', format: 'date-time' },
                    motivoCancelamento: { type: 'string', description: 'Só em cancelamentos.' },
                },
            },
            DetalheEncomenda: {
                type: 'object',
                properties: {
                    codigoRastreio: { type: 'string' },
                    nomeRemetente: { type: 'string' },
                    localRemetente: { $ref: '#/components/schemas/Local' },
                    nomeDestinatario: { type: 'string' },
                    localDestinatario: { $ref: '#/components/schemas/Local' },
                    emailDestinatario: { type: 'string', format: 'email' },
                    descricao: { type: 'string' },
                    conteudo: { type: 'string', enum: ['documento', 'volume'] },
                    pesoKg: { type: 'number' },
                    prioridade: { $ref: '#/components/schemas/Prioridade' },
                    situacao: { $ref: '#/components/schemas/Situacao' },
                    criadoEm: { type: 'string', format: 'date-time' },
                    atualizadoEm: { type: 'string', format: 'date-time' },
                    historicoMovimentacao: { type: 'array', items: { $ref: '#/components/schemas/Movimentacao' } },
                },
            },
        },
    },
};
