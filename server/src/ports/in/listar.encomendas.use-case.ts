import type { Package } from '#domain/package.js';

/** Parâmetros como chegam da requisição; o caso de uso os valida (RN23–RN25). */
export interface ListarEncomendasComando {
    prioridade?: string;
    situacao?: string;
    /** Data `AAAA-MM-DD`, inclusiva, sobre a data de criação. */
    dataInicio?: string;
    dataFim?: string;
    /** Começa em 1. Padrão: 1. */
    pagina?: number;
}

export interface ResultadoListagem {
    itens: Package[];
    pagina: number;
    tamanhoPagina: number;
    total: number;
    totalPaginas: number;
}

export interface ListarEncomendasUseCase {
    execute(comando: ListarEncomendasComando): Promise<ResultadoListagem>;
}
