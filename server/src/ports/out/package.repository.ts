import type { Package, Prioridade, Situacao } from '#domain/package.js';

/** Critérios combináveis da listagem (RN24). Datas inclusivas, sobre a data de criação. */
export interface FiltroEncomendas {
    prioridade?: Prioridade;
    situacao?: Situacao;
    criadoDesde?: Date;
    criadoAte?: Date;
}

export interface PaginaEncomendas {
    itens: Package[];
    /** Total de encomendas que atendem ao filtro, em todas as páginas. */
    total: number;
}

export interface IPackageRepository {
    save(pack: Package): Promise<void>;
    findById(id: string): Promise<Package | null>;
    /**
     * Lista uma página (começa em 1) das encomendas que atendem ao filtro,
     * ordenadas por prioridade (alta > média > baixa) e, em empate, da mais
     * antiga para a mais recente (RN06, RN07).
     */
    listar(filtro: FiltroEncomendas, pagina: number, tamanhoPagina: number): Promise<PaginaEncomendas>;
}
