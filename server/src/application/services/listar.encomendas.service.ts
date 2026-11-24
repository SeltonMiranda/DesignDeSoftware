import { DadosInvalidosError } from '#domain/erros.js';
import { PRIORIDADES, SITUACOES } from '#domain/package.js';
import type { Prioridade, Situacao } from '#domain/package.js';
import type {
    ListarEncomendasComando,
    ListarEncomendasUseCase,
    ResultadoListagem,
} from '#application/ports/in/listar.encomendas.use-case.js';
import type { FiltroEncomendas, IPackageRepository } from '#application/ports/out/package.repository.js';

export const TAMANHO_PAGINA = 10; // RN25

/** Os campi ficam no fuso de Brasília (sem horário de verão desde 2019). */
const FUSO_CAMPUS = '-03:00';

/** Listagem de encomendas com filtros e paginação (RF05). */
export class ListarEncomendasService implements ListarEncomendasUseCase {
    constructor(private readonly packageRepository: IPackageRepository) {}

    async execute(comando: ListarEncomendasComando = {}): Promise<ResultadoListagem> {
        const filtro: FiltroEncomendas = {};
        const prioridade = valor(comando.prioridade);
        if (prioridade !== undefined) {
            if (!(PRIORIDADES as readonly string[]).includes(prioridade)) {
                throw new DadosInvalidosError(`Prioridade deve ser ${PRIORIDADES.join(', ')}.`);
            }
            filtro.prioridade = prioridade as Prioridade;
        }
        const situacao = valor(comando.situacao);
        if (situacao !== undefined) {
            if (!(SITUACOES as readonly string[]).includes(situacao)) {
                throw new DadosInvalidosError(`Situação deve ser ${SITUACOES.join(', ')}.`);
            }
            filtro.situacao = situacao as Situacao;
        }
        const inicio = valor(comando.dataInicio);
        const fim = valor(comando.dataFim);
        if (inicio !== undefined) filtro.criadoDesde = instante(inicio, 'dataInicio', '00:00:00.000');
        if (fim !== undefined) filtro.criadoAte = instante(fim, 'dataFim', '23:59:59.999');
        if (inicio !== undefined && fim !== undefined && inicio > fim) {
            throw new DadosInvalidosError('A data de início não pode ser posterior à data de fim.');
        }

        const pagina = comando.pagina ?? 1;
        if (!Number.isInteger(pagina) || pagina < 1) {
            throw new DadosInvalidosError('Página deve ser um inteiro maior ou igual a 1.');
        }

        const { itens, total } = await this.packageRepository.listar(filtro, pagina, TAMANHO_PAGINA);
        return {
            itens,
            pagina,
            tamanhoPagina: TAMANHO_PAGINA,
            total,
            totalPaginas: Math.ceil(total / TAMANHO_PAGINA),
        };
    }
}

/** Texto vazio equivale a parâmetro ausente. */
function valor(v: string | undefined): string | undefined {
    const t = typeof v === 'string' ? v.trim() : undefined;
    return t ? t : undefined;
}

function instante(data: string, campo: string, hora: string): Date {
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
    const erro = new DadosInvalidosError(`${campo} deve ser uma data válida no formato AAAA-MM-DD.`);
    if (!partes) throw erro;
    const [ano, mes, dia] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
    const civil = new Date(Date.UTC(ano, mes - 1, dia));
    // Rejeita datas inexistentes (ex.: 2026-02-31), que o calendário “rolaria” para o mês seguinte.
    if (civil.getUTCFullYear() !== ano || civil.getUTCMonth() !== mes - 1 || civil.getUTCDate() !== dia) {
        throw erro;
    }
    return new Date(`${data}T${hora}${FUSO_CAMPUS}`);
}
