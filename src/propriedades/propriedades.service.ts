import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Propriedade } from './propriedade.entity';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class PropriedadesService {
  constructor(
    @InjectRepository(Propriedade)
    private readonly repo: Repository<Propriedade>,
    private readonly ctx: TenantContextService,
  ) {}

  findAll() {
    return this.repo.find({
      where: { tenantId: this.ctx.requireTenantId() },
      order: { nome: 'ASC' },
    });
  }

  async findOne(id: string) {
    const prop = await this.repo.findOne({
      where: { id, tenantId: this.ctx.requireTenantId() },
    });
    if (!prop) throw new NotFoundException('Propriedade não encontrada');
    return prop;
  }

  create(data: Partial<Propriedade>) {
    const prop = this.repo.create({ ...data, tenantId: this.ctx.requireTenantId() });
    return this.repo.save(prop);
  }

  async update(id: string, data: Partial<Propriedade>) {
    const prop = await this.findOne(id);
    const { tenantId, ...rest } = data as any;
    return this.repo.save(this.repo.merge(prop, rest));
  }

  async remove(id: string) {
    const prop = await this.findOne(id);
    return this.repo.remove(prop);
  }
}
