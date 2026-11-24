import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ListarEncomendasService, TAMANHO_PAGINA } from '../../src/application/services/listar.encomendas.service.js';
import type { FiltroEncomendas, IPackageRepository } from '../../src/application/ports/out/package.repository.js';
import { DadosInvalidosError } from '../../src/domain/erros.js';
import { Package } from '../../src/domain/package.js';
import { dadosValidos } from '../fixtures/dados.js';

/** Repositório que registra o que recebeu e devolve um total fixo. */
class RepositorioEspiao implements IPackageRepository {
    chamadas: Array<{ filtro: FiltroEncomendas; pagina: number; tamanho: number }> = [];
    constructor(private readonly total = 0, private readonly itens: Package[] = []) {}
    async save(): Promise<void> {}
    async findById(): Promise<Package | null> { return null; }
    async listar(filtro: FiltroEncomendas, pagina: number, tamanho: number) {
        this.chamadas.push({ filtro, pagina, tamanho });
        return { itens: this.itens, total: this.total };
    }
}

test('sem parâmetros: página 1, 10 por página, sem filtros', async () => {
    const repo = new RepositorioEspiao(0);
    const r = await new ListarEncomendasService(repo).execute({});
    assert.deepEqual(repo.chamadas[0], { filtro: {}, pagina: 1, tamanho: TAMANHO_PAGINA });
    assert.equal(TAMANHO_PAGINA, 10);
    assert.deepEqual([r.pagina, r.tamanhoPagina, r.total, r.totalPaginas], [1, 10, 0, 0]);
});

test('calcula total de páginas e devolve os itens do repositório', async () => {
    const item = Package.cadastrar(dadosValidos, 'POL-A', new Date('2026-11-15T15:00:00Z'));
    const r = await new ListarEncomendasService(new RepositorioEspiao(21, [item])).execute({ pagina: 3 });
    assert.equal(r.totalPaginas, 3);
    assert.equal(r.pagina, 3);
    assert.deepEqual(r.itens.map((e) => e.id), ['POL-A']);
});

test('filtros combinados chegam ao repositório; datas são inclusivas no fuso do campus', async () => {
    const repo = new RepositorioEspiao();
    await new ListarEncomendasService(repo).execute({
        prioridade: 'alta', situacao: 'EM_TRANSITO', dataInicio: '2026-11-01', dataFim: '2026-11-30',
    });
    const { filtro } = repo.chamadas[0]!;
    assert.equal(filtro.prioridade, 'alta');
    assert.equal(filtro.situacao, 'EM_TRANSITO');
    assert.equal(filtro.criadoDesde?.toISOString(), '2026-11-01T03:00:00.000Z');
    assert.equal(filtro.criadoAte?.toISOString(), '2026-12-01T02:59:59.999Z');
});

test('texto vazio equivale a filtro ausente; início e fim iguais são aceitos', async () => {
    const repo = new RepositorioEspiao();
    const servico = new ListarEncomendasService(repo);
    await servico.execute({ prioridade: '', situacao: ' ', dataInicio: '' });
    assert.deepEqual(repo.chamadas[0]!.filtro, {});
    await servico.execute({ dataInicio: '2026-11-10', dataFim: '2026-11-10' });
    assert.equal(repo.chamadas.length, 2);
});

const invalidos: Array<[string, Parameters<ListarEncomendasService['execute']>[0]]> = [
    ['prioridade desconhecida', { prioridade: 'urgente' }],
    ['situação desconhecida', { situacao: 'PERDIDA' }],
    ['data fora do formato', { dataInicio: '10/11/2026' }],
    ['data inexistente', { dataFim: '2026-02-31' }],
    ['início posterior ao fim (RN23)', { dataInicio: '2026-11-20', dataFim: '2026-11-19' }],
    ['página zero', { pagina: 0 }],
    ['página fracionária', { pagina: 1.5 }],
    ['página não numérica', { pagina: Number.NaN }],
];
for (const [nome, comando] of invalidos) {
    test(`rejeita ${nome} sem consultar o repositório`, async () => {
        const repo = new RepositorioEspiao();
        await assert.rejects(new ListarEncomendasService(repo).execute(comando), DadosInvalidosError);
        assert.equal(repo.chamadas.length, 0);
    });
}
