import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Financeiro } from './financeiro.entity';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class FinanceiroService {
  constructor(
    @InjectRepository(Financeiro)
    private repo: Repository<Financeiro>,
    private readonly ctx: TenantContextService,
  ) {}

  // Sempre escopado pelo tenant. fazendaId é um sub-filtro opcional (qual propriedade).
  findAll(fazendaId?: string) {
    const qb = this.repo
      .createQueryBuilder('f')
      .where('f."tenantId" = :tid', { tid: this.ctx.requireTenantId() });
    if (fazendaId && fazendaId !== 'none') {
      qb.andWhere('f."fazendaId" = :fazendaId', { fazendaId });
    }
    return qb.orderBy('f.data', 'DESC').getMany();
  }

  async findOne(id: string) {
    const f = await this.repo.findOne({ where: { id, tenantId: this.ctx.requireTenantId() } });
    if (!f) throw new NotFoundException('Lançamento não encontrado');
    return f;
  }

  create(data: Partial<Financeiro>) {
    return this.repo.save({ ...data, tenantId: this.ctx.requireTenantId() });
  }

  async update(id: string, data: Partial<Financeiro>) {
    const existing = await this.findOne(id);
    const { tenantId, ...rest } = data as any;
    return this.repo.save(this.repo.merge(existing, rest));
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.repo.delete({ id, tenantId: this.ctx.requireTenantId() });
  }
}
