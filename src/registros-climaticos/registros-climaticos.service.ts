import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository, Between } from 'typeorm'
import { RegistroClimatico } from './registro-climatico.entity'
import { TenantContextService } from '../tenants/tenant-context.service'

@Injectable()
export class RegistrosClimaticosService {
  constructor(
    @InjectRepository(RegistroClimatico)
    private repo: Repository<RegistroClimatico>,
    private readonly ctx: TenantContextService,
  ) {}

  findAll(propriedadeId?: string, startDate?: string, endDate?: string) {
    const where: any = { tenantId: this.ctx.requireTenantId() }
    if (propriedadeId) where.propriedade_id = propriedadeId
    if (startDate && endDate) where.data = Between(startDate, endDate)
    return this.repo.find({ where, order: { data: 'ASC' } })
  }

  create(data: Partial<RegistroClimatico>) {
    return this.repo.save(this.repo.create({ ...data, tenantId: this.ctx.requireTenantId() }))
  }

  async remove(id: string) {
    const reg = await this.repo.findOne({ where: { id, tenantId: this.ctx.requireTenantId() } })
    if (!reg) throw new NotFoundException('Registro não encontrado')
    return this.repo.delete({ id, tenantId: this.ctx.requireTenantId() } as any)
  }
}
