import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Atividade, StatusAtividade } from './atividade.entity';
import { TenantContextService } from '../tenants/tenant-context.service';
import { EstoqueService } from '../estoque/estoque.service';

@Injectable()
export class AtividadesService {
  constructor(
    @InjectRepository(Atividade)
    private repo: Repository<Atividade>,
    private readonly ctx: TenantContextService,
    private readonly estoque: EstoqueService,
  ) {}

  private tid() {
    return this.ctx.requireTenantId();
  }

  async findAll(filters?: { safraId?: string; status?: string; tipo?: string }) {
    const qb = this.repo.createQueryBuilder('a')
      .where('a.tenantId = :tid', { tid: this.tid() })
      .orderBy('a.createdAt', 'DESC');

    if (filters?.safraId) qb.andWhere('a.safraId = :sid', { sid: filters.safraId });
    if (filters?.status) qb.andWhere('a.status = :st', { st: filters.status });
    if (filters?.tipo) qb.andWhere('a.tipo = :tp', { tp: filters.tipo });

    return qb.getMany();
  }

  async findOne(id: string) {
    const a = await this.repo.findOne({ where: { id, tenantId: this.tid() } });
    if (!a) throw new NotFoundException('Atividade não encontrada');
    return a;
  }

  async create(data: Partial<Atividade>) {
    this.validar(data);
    const tid = this.tid();

    // Código sequencial por safra (ou global se sem safra)
    const max = await this.repo
      .createQueryBuilder('a')
      .select('MAX(a.codigo)', 'max')
      .where('a.tenantId = :tid', { tid })
      .andWhere(data.safraId ? 'a.safraId = :sid' : '1=1', { sid: data.safraId })
      .getRawOne();

    const codigo = (Number(max?.max) || 0) + 1;

    const entity = this.repo.create({ ...data, tenantId: tid, codigo });
    const saved = await this.repo.save(entity);
    await this.sincronizarBaixaEstoque(saved);
    return saved;
  }

  async update(id: string, data: Partial<Atividade>) {
    this.validar(data);
    const existing = await this.findOne(id);
    const { tenantId, codigo, ...rest } = data as any;
    const saved = await this.repo.save(this.repo.merge(existing, rest));
    await this.sincronizarBaixaEstoque(saved);
    return saved;
  }

  async updateStatus(id: string, status: StatusAtividade) {
    const valid: StatusAtividade[] = ['A_FAZER', 'EM_PROGRESSO', 'REVISAR', 'CONCLUIDA'];
    if (!valid.includes(status))
      throw new BadRequestException('Status inválido');
    const a = await this.findOne(id);
    a.status = status;
    const saved = await this.repo.save(a);
    await this.sincronizarBaixaEstoque(saved);
    return saved;
  }

  async remove(id: string) {
    const a = await this.findOne(id);
    // Devolve o estoque: remove as baixas automáticas geradas por esta atividade
    await this.estoque.removeMovimentacoesPorAtividade(a.id);
    return this.repo.remove(a);
  }

  /**
   * Mantém o estoque em sincronia com a atividade (idempotente):
   * - remove qualquer baixa automática anterior desta atividade;
   * - se a atividade estiver CONCLUÍDA, gera uma SAÍDA para cada insumo
   *   vinculado ao catálogo (insumoId) com local e total válidos.
   * Chamado em create/update/updateStatus. Reverter = sair de CONCLUÍDA e re-sincronizar.
   */
  private async sincronizarBaixaEstoque(atividade: Atividade) {
    await this.estoque.removeMovimentacoesPorAtividade(atividade.id);

    if (atividade.status !== 'CONCLUIDA') return;

    const data = atividade.dataFim || atividade.dataInicio || new Date().toISOString().slice(0, 10);

    for (const ins of atividade.insumos || []) {
      if (!ins.insumoId || !ins.localEstoqueId) continue; // insumo de texto livre → sem baixa
      const total = Number(ins.total);
      if (!total || total <= 0) continue;

      try {
        await this.estoque.createMovimentacao({
          tipo: 'SAIDA',
          insumoId: ins.insumoId,
          localOrigemId: ins.localEstoqueId,
          quantidade: total,
          data,
          notas: `Baixa automática — atividade #${String(atividade.codigo).padStart(3, '0')}`,
          atividadeId: atividade.id,
        } as any);
      } catch {
        // Insumo ou local removido do catálogo após o vínculo: ignora a baixa
        // desse item (a atividade continua válida), não bloqueia o salvamento.
      }
    }
  }

  private validar(data: Partial<Atividade>) {
    if (data.dataInicio && data.dataFim && data.dataInicio > data.dataFim)
      throw new BadRequestException('Data de início não pode ser posterior à data de término');
    if (data.insumos) {
      for (const ins of data.insumos) {
        if (ins.dosePorHa != null && Number(ins.dosePorHa) < 0)
          throw new BadRequestException('Dose do insumo não pode ser negativa');
        if (ins.total != null && Number(ins.total) < 0)
          throw new BadRequestException('Total do insumo não pode ser negativo');
      }
    }
    if (data.talhoes) {
      for (const t of data.talhoes) {
        if (Number(t.percentual) < 0 || Number(t.percentual) > 100)
          throw new BadRequestException('Percentual do talhão deve estar entre 0 e 100');
      }
    }
  }
}
