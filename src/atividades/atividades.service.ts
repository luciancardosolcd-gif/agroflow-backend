import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Atividade, StatusAtividade } from './atividade.entity';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class AtividadesService {
  constructor(
    @InjectRepository(Atividade)
    private repo: Repository<Atividade>,
    private readonly ctx: TenantContextService,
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
    return this.repo.save(entity);
  }

  async update(id: string, data: Partial<Atividade>) {
    this.validar(data);
    const existing = await this.findOne(id);
    const { tenantId, codigo, ...rest } = data as any;
    return this.repo.save(this.repo.merge(existing, rest));
  }

  async updateStatus(id: string, status: StatusAtividade) {
    const valid: StatusAtividade[] = ['A_FAZER', 'EM_PROGRESSO', 'REVISAR', 'CONCLUIDA'];
    if (!valid.includes(status))
      throw new BadRequestException('Status inválido');
    const a = await this.findOne(id);
    a.status = status;
    return this.repo.save(a);
  }

  async remove(id: string) {
    const a = await this.findOne(id);
    return this.repo.remove(a);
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
