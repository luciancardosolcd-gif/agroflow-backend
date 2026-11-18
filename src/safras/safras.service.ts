import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Safra } from './safra.entity';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class SafrasService {
  constructor(
    @InjectRepository(Safra)
    private readonly repo: Repository<Safra>,
    private readonly ctx: TenantContextService,
  ) {}

  findAll(propriedadeId?: string) {
    const where: any = { tenantId: this.ctx.requireTenantId() };
    if (propriedadeId) where.propriedadeId = propriedadeId;
    return this.repo.find({ where, relations: ['propriedade'], order: { createdAt: 'DESC' } });
  }

  async findOne(id: string) {
    const safra = await this.repo.findOne({
      where: { id, tenantId: this.ctx.requireTenantId() },
      relations: ['propriedade'],
    });
    if (!safra) throw new NotFoundException('Safra não encontrada');
    return safra;
  }

  create(data: Partial<Safra>) {
    const safra = this.repo.create({ ...data, tenantId: this.ctx.requireTenantId() });
    return this.repo.save(safra);
  }

  async update(id: string, data: Partial<Safra>) {
    const safra = await this.findOne(id);
    const { tenantId, ...rest } = data as any;
    return this.repo.save(this.repo.merge(safra, rest));
  }

  async remove(id: string) {
    const safra = await this.findOne(id);
    return this.repo.remove(safra);
  }
}
