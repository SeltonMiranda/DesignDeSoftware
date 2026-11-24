import type { Repository, SelectQueryBuilder } from 'typeorm';
import type { Package } from '#domain/package.js';
import type {
    FiltroEncomendas,
    IPackageRepository,
    PaginaEncomendas,
} from '#application/ports/out/package.repository.js';
import { PackageSchema } from '#infra/database/package.entity.js';
import { PackageMapper } from '#infra/database/package.mapper.js';

/** Adaptador de saída: persiste encomendas no PostgreSQL via TypeORM. */
export class TypeOrmPackageRepository implements IPackageRepository {
    constructor(private readonly repo: Repository<PackageSchema>) {}

    async save(pack: Package): Promise<void> {
        await this.repo.save(PackageMapper.toPersistence(pack));
    }

    async findById(id: string): Promise<Package | null> {
        const row = await this.repo.findOneBy({ id });
        return row ? PackageMapper.toDomain(row) : null;
    }

    async listar(filtro: FiltroEncomendas, pagina: number, tamanhoPagina: number): Promise<PaginaEncomendas> {
        const base = this.aplicarFiltro(this.repo.createQueryBuilder('e'), filtro);
        const total = await base.clone().getCount();

        // Prioridade é texto no banco; a ordem de negócio é alta > média > baixa (RN06).
        const linhas = await base
            .leftJoinAndSelect('e.localRemetente', 'lr')
            .leftJoinAndSelect('e.localDestinatario', 'ld')
            .addSelect(
                `CASE e.prioridade WHEN 'alta' THEN 3 WHEN 'media' THEN 2 ELSE 1 END`,
                'ordem_prioridade',
            )
            .orderBy('ordem_prioridade', 'DESC')
            .addOrderBy('e.createdAt', 'ASC')
            .addOrderBy('e.id', 'ASC')
            .skip((pagina - 1) * tamanhoPagina)
            .take(tamanhoPagina)
            .getMany();

        return { itens: linhas.map(PackageMapper.toDomain), total };
    }

    private aplicarFiltro(
        qb: SelectQueryBuilder<PackageSchema>,
        filtro: FiltroEncomendas,
    ): SelectQueryBuilder<PackageSchema> {
        if (filtro.prioridade) qb.andWhere('e.prioridade = :prioridade', { prioridade: filtro.prioridade });
        if (filtro.situacao) qb.andWhere('e.situacao = :situacao', { situacao: filtro.situacao });
        if (filtro.criadoDesde) qb.andWhere('e.createdAt >= :desde', { desde: filtro.criadoDesde });
        if (filtro.criadoAte) qb.andWhere('e.createdAt <= :ate', { ate: filtro.criadoAte });
        return qb;
    }
}
