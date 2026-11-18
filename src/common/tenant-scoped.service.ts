import { NotFoundException } from '@nestjs/common';
import { Repository, DeepPartial, ObjectLiteral } from 'typeorm';
import { TenantContextService } from '../tenants/tenant-context.service';

/**
 * Camada de acesso a dados com escopo OBRIGATÓRIO de tenant.
 * Toda operação injeta/valida o tenantId do contexto — torna impossível
 * esquecer o filtro e fecha o IDOR (findOne/update/remove só enxergam
 * registros da própria fazenda). Serviços de domínio devem estender esta base.
 *
 * Fail-closed: sem contexto de tenant, requireTenantId() lança 403.
 */
export abstract class TenantScopedService<T extends ObjectLiteral> {
  protected constructor(
    protected readonly repo: Repository<T>,
    protected readonly ctx: TenantContextService,
  ) {}

  protected scopedWhere(extra: Record<string, any> = {}) {
    return { ...extra, tenantId: this.ctx.requireTenantId() };
  }

  findAll(extra: Record<string, any> = {}) {
    return this.repo.find({ where: this.scopedWhere(extra) as any });
  }

  async findOne(id: string) {
    const found = await this.repo.findOne({ where: this.scopedWhere({ id }) as any });
    if (!found) throw new NotFoundException('Registro não encontrado');
    return found;
  }

  async create(data: DeepPartial<T>) {
    const entity = this.repo.create({
      ...(data as any),
      tenantId: this.ctx.requireTenantId(),
    });
    return this.repo.save(entity as any);
  }

  async update(id: string, data: DeepPartial<T>) {
    const found = await this.findOne(id);
    if (!found) throw new NotFoundException('Registro não encontrado');
    const clean: any = { ...(data as any) };
    delete clean.tenantId;
    delete clean.id;
    return this.repo.save({ ...(found as any), ...clean });
  }

  async remove(id: string) {
    const found = await this.findOne(id);
    if (!found) throw new NotFoundException('Registro não encontrado');
    await this.repo.delete({ id, tenantId: this.ctx.requireTenantId() } as any);
    return { deleted: true };
  }
}
