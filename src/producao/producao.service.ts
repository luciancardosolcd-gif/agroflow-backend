import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Silo } from './silo.entity';
import { ProdutoProducao } from './produto-producao.entity';
import { MovimentacaoProducao } from './movimentacao-producao.entity';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class ProducaoService {
  constructor(
    @InjectRepository(Silo) private silosRepo: Repository<Silo>,
    @InjectRepository(ProdutoProducao) private produtosRepo: Repository<ProdutoProducao>,
    @InjectRepository(MovimentacaoProducao) private movRepo: Repository<MovimentacaoProducao>,
    private readonly ctx: TenantContextService,
  ) {}

  private tid() {
    return this.ctx.requireTenantId();
  }

  // ─── Silos ────────────────────────────────────────────────────────────────

  findAllSilos(incluirArquivados = false) {
    const where: any = { tenantId: this.tid() };
    if (!incluirArquivados) where.arquivado = false;
    return this.silosRepo.find({ where, order: { nome: 'ASC' } });
  }

  async findOneSilo(id: string) {
    const silo = await this.silosRepo.findOne({ where: { id, tenantId: this.tid() } });
    if (!silo) throw new NotFoundException('Silo não encontrado');
    return silo;
  }

  async createSilo(data: Partial<Silo>) {
    if (!data.nome?.trim()) throw new BadRequestException('Nome do silo é obrigatório');
    return this.silosRepo.save(this.silosRepo.create({ ...data, tenantId: this.tid(), arquivado: false }));
  }

  async updateSilo(id: string, data: Partial<Silo>) {
    const silo = await this.findOneSilo(id);
    return this.silosRepo.save(this.silosRepo.merge(silo, data));
  }

  async arquivarSilo(id: string) {
    const silo = await this.findOneSilo(id);
    silo.arquivado = !silo.arquivado;
    return this.silosRepo.save(silo);
  }

  async removeSilo(id: string) {
    const silo = await this.findOneSilo(id);
    const temMov = await this.movRepo.count({
      where: [
        { tenantId: this.tid(), siloOrigemId: id },
        { tenantId: this.tid(), siloDestinoId: id },
      ],
    });
    if (temMov > 0)
      throw new BadRequestException('Este silo possui movimentações vinculadas. Arquive-o em vez de excluir.');
    return this.silosRepo.remove(silo);
  }

  // ─── Produtos de produção (catálogo) ──────────────────────────────────────

  findAllProdutos() {
    return this.produtosRepo.find({ where: { tenantId: this.tid() }, order: { nome: 'ASC' } });
  }

  async findOneProduto(id: string) {
    const p = await this.produtosRepo.findOne({ where: { id, tenantId: this.tid() } });
    if (!p) throw new NotFoundException('Produto de produção não encontrado');
    return p;
  }

  async createProduto(data: Partial<ProdutoProducao>) {
    if (!data.nome?.trim()) throw new BadRequestException('Nome do produto é obrigatório');
    return this.produtosRepo.save(this.produtosRepo.create({ ...data, tenantId: this.tid() }));
  }

  async updateProduto(id: string, data: Partial<ProdutoProducao>) {
    const p = await this.findOneProduto(id);
    return this.produtosRepo.save(this.produtosRepo.merge(p, data));
  }

  async removeProduto(id: string) {
    const p = await this.findOneProduto(id);
    const temMov = await this.movRepo.count({ where: { tenantId: this.tid(), produtoId: id } });
    if (temMov > 0)
      throw new BadRequestException('Este produto possui movimentações vinculadas. Inative-o em vez de excluir.');
    return this.produtosRepo.remove(p);
  }

  // ─── Movimentações ────────────────────────────────────────────────────────

  async findMovimentacoes(filters?: { dataInicio?: string; dataFim?: string; produtoId?: string; siloId?: string; safraId?: string }) {
    const tid = this.tid();
    const qb = this.movRepo.createQueryBuilder('m')
      .where('m.tenantId = :tid', { tid })
      .orderBy('m.data', 'DESC')
      .addOrderBy('m.createdAt', 'DESC');

    if (filters?.dataInicio) qb.andWhere('m.data >= :di', { di: filters.dataInicio });
    if (filters?.dataFim)    qb.andWhere('m.data <= :df', { df: filters.dataFim });
    if (filters?.produtoId)  qb.andWhere('m.produtoId = :pi', { pi: filters.produtoId });
    if (filters?.safraId)    qb.andWhere('m.safraId = :si', { si: filters.safraId });
    if (filters?.siloId)
      qb.andWhere('(m.siloOrigemId = :sl OR m.siloDestinoId = :sl)', { sl: filters.siloId });

    const movs = await qb.getMany();
    return this.enriquecer(movs);
  }

  async createMovimentacao(data: Partial<MovimentacaoProducao>) {
    this.validarMov(data);
    const tid = this.tid();

    await this.findOneProduto(data.produtoId!);
    if (data.siloOrigemId)  await this.findOneSilo(data.siloOrigemId);
    if (data.siloDestinoId) await this.findOneSilo(data.siloDestinoId);

    if (data.valorUnitario && data.quantidade)
      data.valorTotal = Number(data.valorUnitario) * Math.abs(Number(data.quantidade));

    return this.movRepo.save(this.movRepo.create({ ...data, tenantId: tid }));
  }

  async updateMovimentacao(id: string, data: Partial<MovimentacaoProducao>) {
    const mov = await this.movRepo.findOne({ where: { id, tenantId: this.tid() } });
    if (!mov) throw new NotFoundException('Movimentação não encontrada');
    this.validarMov({ ...mov, ...data });
    if (data.valorUnitario && data.quantidade)
      data.valorTotal = Number(data.valorUnitario) * Math.abs(Number(data.quantidade));
    return this.movRepo.save(this.movRepo.merge(mov, data));
  }

  async removeMovimentacao(id: string) {
    const mov = await this.movRepo.findOne({ where: { id, tenantId: this.tid() } });
    if (!mov) throw new NotFoundException('Movimentação não encontrada');
    return this.movRepo.remove(mov);
  }

  private validarMov(data: Partial<MovimentacaoProducao>) {
    if (!data.produtoId) throw new BadRequestException('Produto é obrigatório');
    if (!data.acao)      throw new BadRequestException('Tipo de ação é obrigatório');
    if (!data.data)      throw new BadRequestException('Data é obrigatória');
    if (data.acao === 'COLHEITA' && !data.siloDestinoId)
      throw new BadRequestException('Silo de destino é obrigatório na colheita');
    if ((data.acao === 'VENDA' || data.acao === 'REMESSA') && !data.siloOrigemId)
      throw new BadRequestException('Silo de origem é obrigatório na saída');
    if (data.acao === 'MOVIMENTACAO' && (!data.siloOrigemId || !data.siloDestinoId))
      throw new BadRequestException('Origem e destino são obrigatórios na movimentação');
    if (data.acao === 'AJUSTE' && !data.siloDestinoId)
      throw new BadRequestException('Silo é obrigatório no ajuste');
    if (data.quantidade != null && Number(data.quantidade) <= 0)
      throw new BadRequestException('Quantidade deve ser maior que zero');
  }

  // ─── Saldos (derivados) ───────────────────────────────────────────────────

  async getSaldos(filters?: { siloId?: string; safraId?: string }) {
    const tid = this.tid();
    const qb = this.movRepo.createQueryBuilder('m')
      .select('m.produtoId', 'produtoId')
      .addSelect('COALESCE(m."siloDestinoId", m."siloOrigemId")', 'siloId')
      .addSelect('m.safraId', 'safraId')
      .addSelect('MAX(m."safraNome")', 'safraNome')
      .addSelect(
        `SUM(CASE WHEN m."siloDestinoId" IS NOT NULL THEN CAST(m.quantidade AS DECIMAL) ELSE 0 END) - ` +
        `SUM(CASE WHEN m."siloOrigemId" IS NOT NULL THEN CAST(m.quantidade AS DECIMAL) ELSE 0 END)`,
        'saldo',
      )
      .addSelect(
        `SUM(CASE WHEN m."siloDestinoId" IS NOT NULL AND m."valorTotal" IS NOT NULL THEN CAST(m."valorTotal" AS DECIMAL) ELSE 0 END) - ` +
        `SUM(CASE WHEN m."siloOrigemId" IS NOT NULL AND m."valorTotal" IS NOT NULL THEN CAST(m."valorTotal" AS DECIMAL) ELSE 0 END)`,
        'valorTotal',
      )
      .where('m.tenantId = :tid', { tid })
      .groupBy('m.produtoId')
      .addGroupBy('COALESCE(m."siloDestinoId", m."siloOrigemId")')
      .addGroupBy('m.safraId');

    if (filters?.siloId)
      qb.andWhere('(m."siloDestinoId" = :sl OR m."siloOrigemId" = :sl)', { sl: filters.siloId });
    if (filters?.safraId)
      qb.andWhere('m.safraId = :si', { si: filters.safraId });

    const rows = await qb.getRawMany();
    if (rows.length === 0) return [];

    const produtoIds = [...new Set(rows.map(r => r.produtoId))];
    const siloIds    = [...new Set(rows.map(r => r.siloId).filter(Boolean))];

    const [produtos, silos] = await Promise.all([
      this.produtosRepo.findByIds(produtoIds),
      siloIds.length ? this.silosRepo.findByIds(siloIds) : Promise.resolve([]),
    ]);
    const produtoMap = Object.fromEntries(produtos.map(p => [p.id, p]));
    const siloMap    = Object.fromEntries(silos.map(s => [s.id, s]));

    return rows.map(r => ({
      produtoId:  r.produtoId,
      siloId:     r.siloId,
      safraId:    r.safraId,
      safraNome:  r.safraNome,
      saldo:      Number(r.saldo),
      valorTotal: Number(r.valorTotal),
      produto:    produtoMap[r.produtoId] ?? null,
      silo:       siloMap[r.siloId] ?? null,
    }));
  }

  async getHistoricoItem(produtoId: string, siloId: string) {
    const tid = this.tid();
    await this.findOneProduto(produtoId);
    await this.findOneSilo(siloId);

    const movs = await this.movRepo.createQueryBuilder('m')
      .where('m.tenantId = :tid', { tid })
      .andWhere('m.produtoId = :pi', { pi: produtoId })
      .andWhere('(m."siloOrigemId" = :sl OR m."siloDestinoId" = :sl)', { sl: siloId })
      .orderBy('m.data', 'ASC')
      .addOrderBy('m.createdAt', 'ASC')
      .getMany();

    const enriquecidas = await this.enriquecer(movs);
    let saldoAcum = 0;
    return enriquecidas.map(m => {
      const delta = m.siloDestinoId === siloId ? Number(m.quantidade) : -Number(m.quantidade);
      saldoAcum += delta;
      return { ...m, delta, saldoApos: saldoAcum };
    }).reverse();
  }

  private async enriquecer(movs: MovimentacaoProducao[]) {
    const produtoIds = [...new Set(movs.map(m => m.produtoId).filter(Boolean))];
    const siloIds = [...new Set([
      ...movs.map(m => m.siloOrigemId),
      ...movs.map(m => m.siloDestinoId),
    ].filter(Boolean))];

    const [produtos, silos] = await Promise.all([
      produtoIds.length ? this.produtosRepo.findByIds(produtoIds) : Promise.resolve([]),
      siloIds.length ? this.silosRepo.findByIds(siloIds) : Promise.resolve([]),
    ]);
    const produtoMap = Object.fromEntries(produtos.map(p => [p.id, p]));
    const siloMap = Object.fromEntries(silos.map(s => [s.id, s]));

    return movs.map(m => ({
      ...m,
      produto:    produtoMap[m.produtoId] ?? null,
      siloOrigem: siloMap[m.siloOrigemId] ?? null,
      siloDestino:siloMap[m.siloDestinoId] ?? null,
    }));
  }
}
