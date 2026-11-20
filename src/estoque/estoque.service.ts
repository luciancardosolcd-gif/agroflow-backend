import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Estoque } from './estoque.entity';
import { LocalEstoque } from './local-estoque.entity';
import { MovimentacaoEstoque, TipoMovimentacao } from './movimentacao-estoque.entity';
import { TenantScopedService } from '../common/tenant-scoped.service';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class EstoqueService extends TenantScopedService<Estoque> {
  constructor(
    @InjectRepository(Estoque) repo: Repository<Estoque>,
    @InjectRepository(LocalEstoque) private locaisRepo: Repository<LocalEstoque>,
    @InjectRepository(MovimentacaoEstoque) private movRepo: Repository<MovimentacaoEstoque>,
    ctx: TenantContextService,
  ) {
    super(repo, ctx);
  }

  findAll() {
    return this.repo.find({ where: this.scopedWhere(), order: { nome: 'ASC' } });
  }

  // ─── Locais de Estoque ────────────────────────────────────────────────────

  findAllLocais(incluirArquivados = false) {
    const tid = this.ctx.requireTenantId();
    const where: any = { tenantId: tid };
    if (!incluirArquivados) where.arquivado = false;
    return this.locaisRepo.find({ where, order: { nome: 'ASC' } });
  }

  async findOneLocal(id: string) {
    const local = await this.locaisRepo.findOne({
      where: { id, tenantId: this.ctx.requireTenantId() },
    });
    if (!local) throw new NotFoundException('Local de estoque não encontrado');
    return local;
  }

  async createLocal(data: Partial<LocalEstoque>) {
    if (!data.nome?.trim()) throw new BadRequestException('Nome do local é obrigatório');
    const tid = this.ctx.requireTenantId();
    const entity = this.locaisRepo.create({ ...data, tenantId: tid, arquivado: false });
    if (data.isPadrao) await this.locaisRepo.update({ tenantId: tid }, { isPadrao: false });
    return this.locaisRepo.save(entity);
  }

  async updateLocal(id: string, data: Partial<LocalEstoque>) {
    const local = await this.findOneLocal(id);
    const tid = this.ctx.requireTenantId();
    if (data.isPadrao) await this.locaisRepo.update({ tenantId: tid }, { isPadrao: false });
    return this.locaisRepo.save(this.locaisRepo.merge(local, data));
  }

  async arquivarLocal(id: string) {
    const local = await this.findOneLocal(id);
    local.arquivado = !local.arquivado;
    if (local.arquivado && local.isPadrao) local.isPadrao = false;
    return this.locaisRepo.save(local);
  }

  async definirLocalPadrao(id: string) {
    const local = await this.findOneLocal(id);
    const tid = this.ctx.requireTenantId();
    await this.locaisRepo.update({ tenantId: tid }, { isPadrao: false });
    local.isPadrao = true;
    return this.locaisRepo.save(local);
  }

  async removeLocal(id: string) {
    const local = await this.findOneLocal(id);
    const temMov = await this.movRepo.count({
      where: [
        { tenantId: this.ctx.requireTenantId(), localOrigemId: id },
        { tenantId: this.ctx.requireTenantId(), localDestinoId: id },
      ],
    });
    if (temMov > 0)
      throw new BadRequestException(
        'Este local possui movimentações vinculadas. Arquive-o em vez de excluir.',
      );
    return this.locaisRepo.remove(local);
  }

  // ─── Movimentações ────────────────────────────────────────────────────────

  async findMovimentacoes(filters?: { dataInicio?: string; dataFim?: string; insumoId?: string; localId?: string }) {
    const tid = this.ctx.requireTenantId();
    const qb = this.movRepo
      .createQueryBuilder('m')
      .where('m.tenantId = :tid', { tid })
      .orderBy('m.data', 'DESC')
      .addOrderBy('m.createdAt', 'DESC');

    if (filters?.dataInicio) qb.andWhere('m.data >= :di', { di: filters.dataInicio });
    if (filters?.dataFim)    qb.andWhere('m.data <= :df', { df: filters.dataFim });
    if (filters?.insumoId)   qb.andWhere('m.insumoId = :ii', { ii: filters.insumoId });
    if (filters?.localId)
      qb.andWhere('(m.localOrigemId = :li OR m.localDestinoId = :li)', { li: filters.localId });

    const movs = await qb.getMany();

    // Enriquecer com nomes de insumo e locais
    const insumoIds  = [...new Set(movs.map(m => m.insumoId).filter(Boolean))];
    const localIds   = [...new Set([
      ...movs.map(m => m.localOrigemId),
      ...movs.map(m => m.localDestinoId),
    ].filter(Boolean))];

    const [insumos, locais] = await Promise.all([
      insumoIds.length ? this.repo.findByIds(insumoIds) : Promise.resolve([]),
      localIds.length  ? this.locaisRepo.findByIds(localIds) : Promise.resolve([]),
    ]);

    const insumoMap = Object.fromEntries(insumos.map(i => [i.id, i]));
    const localMap  = Object.fromEntries(locais.map(l => [l.id, l]));

    return movs.map(m => ({
      ...m,
      insumo:       insumoMap[m.insumoId]  ?? null,
      localOrigem:  localMap[m.localOrigemId]  ?? null,
      localDestino: localMap[m.localDestinoId] ?? null,
    }));
  }

  async createMovimentacao(data: Partial<MovimentacaoEstoque>) {
    // Sanitiza: campos vazios → null para não quebrar o cálculo de saldo
    if (!data.localOrigemId)  (data as any).localOrigemId  = null;
    if (!data.localDestinoId) (data as any).localDestinoId = null;

    this.validarMovimentacao(data);
    const tid = this.ctx.requireTenantId();

    // Verifica existência de insumo e locais no tenant
    const item = await this.findOne(data.insumoId!);
    if (data.localOrigemId)  await this.findOneLocal(data.localOrigemId);
    if (data.localDestinoId) await this.findOneLocal(data.localDestinoId);

    // Sem valor unitário explícito → usa o preço de referência do catálogo
    if ((data.valorUnitario == null || (data.valorUnitario as any) === '') && item.valorUnitario != null)
      data.valorUnitario = item.valorUnitario;

    if (data.valorUnitario && data.quantidade)
      data.valorTotal = Number(data.valorUnitario) * Math.abs(Number(data.quantidade));

    const entity = this.movRepo.create({ ...data, tenantId: tid });
    return this.movRepo.save(entity);
  }

  /** Remove todas as movimentações geradas por baixa automática de uma atividade */
  async removeMovimentacoesPorAtividade(atividadeId: string) {
    const tid = this.ctx.requireTenantId();
    await this.movRepo.delete({ tenantId: tid, atividadeId });
  }

  /** Remove todas as movimentações geradas por baixa de uma manutenção */
  async removeMovimentacoesPorManutencao(manutencaoId: string) {
    const tid = this.ctx.requireTenantId();
    await this.movRepo.delete({ tenantId: tid, manutencaoId });
  }

  async updateMovimentacao(id: string, data: Partial<MovimentacaoEstoque>) {
    const mov = await this.movRepo.findOne({ where: { id, tenantId: this.ctx.requireTenantId() } });
    if (!mov) throw new NotFoundException('Movimentação não encontrada');
    this.validarMovimentacao(data);
    if (data.valorUnitario && data.quantidade)
      data.valorTotal = Number(data.valorUnitario) * Math.abs(Number(data.quantidade));
    return this.movRepo.save(this.movRepo.merge(mov, data));
  }

  private validarMovimentacao(data: Partial<MovimentacaoEstoque>) {
    if (!data.insumoId) throw new BadRequestException('Insumo é obrigatório');
    if (!data.tipo)     throw new BadRequestException('Tipo de movimentação é obrigatório');
    if (data.tipo === 'SAIDA' && !data.localOrigemId)
      throw new BadRequestException('Local de origem é obrigatório para saída');
    if (data.tipo === 'ENTRADA' && !data.localDestinoId)
      throw new BadRequestException('Local de destino é obrigatório para entrada');
    if (data.tipo === 'TRANSFERENCIA' && (!data.localOrigemId || !data.localDestinoId))
      throw new BadRequestException('Origem e destino são obrigatórios para transferência');
    if (data.tipo === 'AJUSTE' && !data.localDestinoId)
      throw new BadRequestException('Local é obrigatório para ajuste');
    if (!data.data) throw new BadRequestException('Data é obrigatória');
  }

  // ─── Saldos (derivados das movimentações) ────────────────────────────────

  async getSaldos(localId?: string) {
    const tid = this.ctx.requireTenantId();

    // Monta query de saldo por (insumo, local)
    const qb = this.movRepo
      .createQueryBuilder('m')
      .select('m.insumoId', 'insumoId')
      .addSelect(
        `SUM(CASE WHEN m."localDestinoId" IS NOT NULL THEN CAST(m.quantidade AS DECIMAL) ELSE 0 END) - ` +
        `SUM(CASE WHEN m."localOrigemId" IS NOT NULL THEN CAST(m.quantidade AS DECIMAL) ELSE 0 END)`,
        'saldo',
      )
      .addSelect(
        `SUM(CASE WHEN m."localDestinoId" IS NOT NULL AND m."valorTotal" IS NOT NULL THEN CAST(m."valorTotal" AS DECIMAL) ELSE 0 END) - ` +
        `SUM(CASE WHEN m."localOrigemId" IS NOT NULL AND m."valorTotal" IS NOT NULL THEN CAST(m."valorTotal" AS DECIMAL) ELSE 0 END)`,
        'valorTotal',
      )
      .addSelect('COALESCE(m."localDestinoId", m."localOrigemId")', 'localId')
      .where('m.tenantId = :tid', { tid })
      .groupBy('m.insumoId')
      .addGroupBy('COALESCE(m."localDestinoId", m."localOrigemId")');

    if (localId)
      qb.andWhere('(m."localDestinoId" = :lid OR m."localOrigemId" = :lid)', { lid: localId });

    const rows = await qb.getRawMany();

    if (rows.length === 0) return [];

    // Enriquecer com nomes
    const insumoIds = [...new Set(rows.map(r => r.insumoId))];
    const localIds  = [...new Set(rows.map(r => r.localId).filter(Boolean))];

    const [insumos, locais] = await Promise.all([
      this.repo.findByIds(insumoIds),
      localIds.length ? this.locaisRepo.findByIds(localIds) : Promise.resolve([]),
    ]);

    const insumoMap = Object.fromEntries(insumos.map(i => [i.id, i]));
    const localMap  = Object.fromEntries(locais.map(l => [l.id, l]));

    return rows.map(r => ({
      insumoId:   r.insumoId,
      localId:    r.localId,
      saldo:      Number(r.saldo),
      valorTotal: Number(r.valorTotal),
      insumo:     insumoMap[r.insumoId]  ?? null,
      local:      localMap[r.localId]    ?? null,
    }));
  }

  async getHistoricoItem(insumoId: string, localId: string) {
    const tid = this.ctx.requireTenantId();
    await this.findOne(insumoId);
    await this.findOneLocal(localId);

    const movs = await this.movRepo
      .createQueryBuilder('m')
      .where('m.tenantId = :tid', { tid })
      .andWhere('m.insumoId = :ii', { ii: insumoId })
      .andWhere('(m."localOrigemId" = :li OR m."localDestinoId" = :li)', { li: localId })
      .orderBy('m.data', 'ASC')
      .addOrderBy('m.createdAt', 'ASC')
      .getMany();

    // Calcula saldo acumulado
    let saldoAcum = 0;
    const localIds = [...new Set([
      ...movs.map(m => m.localOrigemId),
      ...movs.map(m => m.localDestinoId),
    ].filter(Boolean))];
    const locais = await this.locaisRepo.findByIds(localIds);
    const localMap = Object.fromEntries(locais.map(l => [l.id, l]));

    return movs.map(m => {
      const delta = m.localDestinoId === localId
        ? Number(m.quantidade)
        : -Number(m.quantidade);
      saldoAcum += delta;
      return {
        ...m,
        delta,
        saldoApos: saldoAcum,
        localOrigem:  localMap[m.localOrigemId]  ?? null,
        localDestino: localMap[m.localDestinoId] ?? null,
      };
    }).reverse(); // mais recente primeiro
  }
}
