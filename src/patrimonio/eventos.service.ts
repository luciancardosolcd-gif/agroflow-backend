import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ManutencaoPatrimonio } from './manutencao.entity';
import { AlertaManutencao } from './alerta-manutencao.entity';
import { PatrimonioService } from './patrimonio.service';
import { EstoqueService } from '../estoque/estoque.service';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class EventosService {
  constructor(
    @InjectRepository(ManutencaoPatrimonio) private manutRepo: Repository<ManutencaoPatrimonio>,
    @InjectRepository(AlertaManutencao) private alertaRepo: Repository<AlertaManutencao>,
    private readonly patrimonio: PatrimonioService,
    private readonly estoque: EstoqueService,
    private readonly ctx: TenantContextService,
  ) {}

  private tid() {
    return this.ctx.requireTenantId();
  }

  // ─── Manutenções ──────────────────────────────────────────────────────────

  async findManutencoes(filters?: { patrimonioId?: string; dataInicio?: string; dataFim?: string }) {
    const qb = this.manutRepo.createQueryBuilder('m')
      .where('m.tenantId = :tid', { tid: this.tid() })
      .orderBy('m.data', 'DESC')
      .addOrderBy('m.createdAt', 'DESC');
    if (filters?.patrimonioId) qb.andWhere('m.patrimonioId = :pid', { pid: filters.patrimonioId });
    if (filters?.dataInicio)   qb.andWhere('m.data >= :di', { di: filters.dataInicio });
    if (filters?.dataFim)      qb.andWhere('m.data <= :df', { df: filters.dataFim });
    return qb.getMany();
  }

  async createManutencao(data: Partial<ManutencaoPatrimonio>) {
    this.validarManutencao(data);
    await this.patrimonio.findOne(data.patrimonioId!); // valida tenant/existência
    const saved = await this.manutRepo.save(this.manutRepo.create({ ...data, tenantId: this.tid() }));
    await this.sincronizarBaixa(saved);
    if (saved.horimetro != null)
      await this.patrimonio.atualizarMedidor(saved.patrimonioId, Number(saved.horimetro), 'horimetro');
    return this.manutRepo.findOne({ where: { id: saved.id } });
  }

  async updateManutencao(id: string, data: Partial<ManutencaoPatrimonio>) {
    const existing = await this.getManutencao(id);
    this.validarManutencao({ ...existing, ...data });
    const { tenantId, ...rest } = data as any;
    const saved = await this.manutRepo.save(this.manutRepo.merge(existing, rest));
    await this.sincronizarBaixa(saved);
    if (saved.horimetro != null)
      await this.patrimonio.atualizarMedidor(saved.patrimonioId, Number(saved.horimetro), 'horimetro');
    return this.manutRepo.findOne({ where: { id: saved.id } });
  }

  async removeManutencao(id: string) {
    const m = await this.getManutencao(id);
    await this.estoque.removeMovimentacoesPorManutencao(m.id); // devolve o estoque
    return this.manutRepo.remove(m);
  }

  private async getManutencao(id: string) {
    const m = await this.manutRepo.findOne({ where: { id, tenantId: this.tid() } });
    if (!m) throw new NotFoundException('Manutenção não encontrada');
    return m;
  }

  /**
   * Baixa dos itens da manutenção no Estoque de Insumos (idempotente):
   * remove as baixas anteriores desta manutenção e recria uma SAÍDA por item
   * vinculado ao catálogo. Também recalcula o custoTotal pelo preço de referência.
   */
  private async sincronizarBaixa(manutencao: ManutencaoPatrimonio) {
    await this.estoque.removeMovimentacoesPorManutencao(manutencao.id);

    let custoTotal = 0;
    for (const item of manutencao.itens || []) {
      const qtd = Number(item.quantidade);
      if (!item.insumoId || !manutencao.localEstoqueId || !qtd || qtd <= 0) continue;
      try {
        const catalogo = await this.estoque.findOne(item.insumoId);
        const preco = catalogo.valorUnitario != null ? Number(catalogo.valorUnitario) : 0;
        custoTotal += qtd * preco;
        await this.estoque.createMovimentacao({
          tipo: 'SAIDA',
          insumoId: item.insumoId,
          localOrigemId: manutencao.localEstoqueId,
          quantidade: qtd,
          data: manutencao.data,
          notas: `Baixa — manutenção de patrimônio`,
          manutencaoId: manutencao.id,
        } as any);
      } catch {
        // Insumo/local removido do catálogo: ignora a baixa desse item,
        // não bloqueia o registro da manutenção.
      }
    }

    if (Number(manutencao.custoTotal) !== custoTotal) {
      manutencao.custoTotal = custoTotal;
      await this.manutRepo.update({ id: manutencao.id }, { custoTotal });
    }
  }

  private validarManutencao(data: Partial<ManutencaoPatrimonio>) {
    if (!data.patrimonioId) throw new BadRequestException('Patrimônio é obrigatório');
    if (!data.data) throw new BadRequestException('Data é obrigatória');
    if (data.horimetro != null && Number(data.horimetro) < 0)
      throw new BadRequestException('Horímetro não pode ser negativo');
    for (const item of data.itens || []) {
      if (item.quantidade != null && Number(item.quantidade) < 0)
        throw new BadRequestException('Quantidade do item não pode ser negativa');
    }
  }

  // ─── Alertas de manutenção ────────────────────────────────────────────────

  findAlertas(patrimonioId?: string) {
    const where: any = { tenantId: this.tid() };
    if (patrimonioId) where.patrimonioId = patrimonioId;
    return this.alertaRepo.find({ where, order: { createdAt: 'DESC' } });
  }

  async createAlerta(data: Partial<AlertaManutencao>) {
    this.validarAlerta(data);
    await this.patrimonio.findOne(data.patrimonioId!);
    const alvo = this.calcAlvo(data);
    return this.alertaRepo.save(this.alertaRepo.create({ ...data, alvoHorimetro: alvo, tenantId: this.tid() }));
  }

  async updateAlerta(id: string, data: Partial<AlertaManutencao>) {
    const a = await this.getAlerta(id);
    this.validarAlerta({ ...a, ...data });
    const merged = this.alertaRepo.merge(a, data);
    merged.alvoHorimetro = this.calcAlvo(merged);
    return this.alertaRepo.save(merged);
  }

  async removeAlerta(id: string) {
    const a = await this.getAlerta(id);
    return this.alertaRepo.remove(a);
  }

  private async getAlerta(id: string) {
    const a = await this.alertaRepo.findOne({ where: { id, tenantId: this.tid() } });
    if (!a) throw new NotFoundException('Alerta não encontrado');
    return a;
  }

  private calcAlvo(data: Partial<AlertaManutencao>): number | null {
    if (data.modo === 'HORIMETRO' && data.ultimoHorimetro != null && data.periodoH != null)
      return Number(data.ultimoHorimetro) + Number(data.periodoH);
    return null;
  }

  private validarAlerta(data: Partial<AlertaManutencao>) {
    if (!data.patrimonioId) throw new BadRequestException('Patrimônio é obrigatório');
    if (!data.mensagem?.trim()) throw new BadRequestException('Mensagem do alerta é obrigatória');
    if (data.modo === 'HORIMETRO') {
      if (data.periodoH == null || Number(data.periodoH) <= 0)
        throw new BadRequestException('Informe o intervalo em horas');
      if (data.ultimoHorimetro == null || Number(data.ultimoHorimetro) < 0)
        throw new BadRequestException('Informe o horímetro da última manutenção');
    }
  }
}
