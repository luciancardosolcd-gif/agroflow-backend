import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Talhao } from './talhoes.entity';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class TalhoesService {
  constructor(
    @InjectRepository(Talhao) private repo: Repository<Talhao>,
    private readonly ctx: TenantContextService,
  ) {}

  findAll(propriedadeId?: string) {
    const where: any = { tenantId: this.ctx.requireTenantId() };
    if (propriedadeId) where.propriedade_id = propriedadeId;
    return this.repo.find({ where });
  }

  async findOne(id: string) {
    const talhao = await this.repo.findOne({
      where: { id, tenantId: this.ctx.requireTenantId() },
    });
    if (!talhao) throw new NotFoundException('Talhão não encontrado');
    return talhao;
  }

  create(data: Partial<Talhao>) {
    return this.repo.save(this.repo.create({ ...data, tenantId: this.ctx.requireTenantId() }));
  }

  async update(id: string, data: Partial<Talhao>) {
    await this.findOne(id);
    const { tenantId, ...rest } = data as any;
    await this.repo.update({ id, tenantId: this.ctx.requireTenantId() } as any, rest);
    return this.findOne(id);
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.repo.delete({ id, tenantId: this.ctx.requireTenantId() } as any);
  }
}
