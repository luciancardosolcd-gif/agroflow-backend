import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Contrato } from './contrato.entity';
import { TenantScopedService } from '../common/tenant-scoped.service';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class ContratosService extends TenantScopedService<Contrato> {
  constructor(
    @InjectRepository(Contrato) repo: Repository<Contrato>,
    ctx: TenantContextService,
  ) {
    super(repo, ctx);
  }
}
