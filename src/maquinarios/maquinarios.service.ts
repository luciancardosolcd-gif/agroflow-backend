import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Maquinario } from './maquinario.entity';
import { TenantScopedService } from '../common/tenant-scoped.service';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class MaquinariosService extends TenantScopedService<Maquinario> {
  constructor(
    @InjectRepository(Maquinario) repo: Repository<Maquinario>,
    ctx: TenantContextService,
  ) {
    super(repo, ctx);
  }
}
