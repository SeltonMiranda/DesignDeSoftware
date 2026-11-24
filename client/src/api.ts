export type Prioridade = 'baixa' | 'media' | 'alta';
export type Situacao = 'AGUARDANDO_COLETA' | 'EM_TRANSITO' | 'ENTREGUE' | 'CANCELADA';

export interface ResumoEncomenda {
    codigoRastreio: string;
    situacao: Situacao;
    prioridade: Prioridade;
    nomeRemetente: string;
    nomeDestinatario: string;
    criadoEm: string;
    atualizadoEm: string;
}

export interface Pagina {
    itens: ResumoEncomenda[];
    pagina: number;
    tamanhoPagina: number;
    total: number;
    totalPaginas: number;
}

export interface Local {
    id: number;
    campus: string;
    predio: string;
    sala: string;
}

export interface Movimentacao {
    situacao: Situacao;
    ocorridoEm: string;
    motivoCancelamento?: string;
}

export interface DetalheEncomenda {
    codigoRastreio: string;
    nomeRemetente: string;
    localRemetente: Local;
    nomeDestinatario: string;
    localDestinatario: Local;
    emailDestinatario: string;
    descricao: string;
    conteudo: 'documento' | 'volume';
    pesoKg: number;
    prioridade: Prioridade;
    situacao: Situacao;
    criadoEm: string;
    atualizadoEm: string;
    historicoMovimentacao: Movimentacao[];
}

export interface Filtros {
    prioridade: string;
    situacao: string;
    dataInicio: string;
    dataFim: string;
}

const BASE = '/api';

async function pedir<T>(caminho: string): Promise<T> {
    let resposta: Response;
    try {
        resposta = await fetch(`${BASE}${caminho}`);
    } catch {
        throw new Error('Não foi possível falar com o servidor.');
    }
    const corpo: unknown = await resposta.json().catch(() => null);
    if (!resposta.ok) {
        const msg = (corpo as { erro?: string } | null)?.erro;
        throw new Error(msg ?? `Erro ${resposta.status} ao consultar o servidor.`);
    }
    return corpo as T;
}

export function listarEncomendas(filtros: Filtros, pagina: number): Promise<Pagina> {
    const q = new URLSearchParams();
    for (const [chave, valor] of Object.entries(filtros)) if (valor) q.set(chave, valor);
    q.set('pagina', String(pagina));
    return pedir<Pagina>(`/encomendas?${q}`);
}

export function consultarEncomenda(codigo: string): Promise<DetalheEncomenda> {
    return pedir<DetalheEncomenda>(`/encomendas/${encodeURIComponent(codigo)}`);
}
