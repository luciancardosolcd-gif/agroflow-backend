import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cliente } from './cliente.entity';
import { TenantScopedService } from '../common/tenant-scoped.service';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class ClientesService extends TenantScopedService<Cliente> {
  constructor(
    @InjectRepository(Cliente) repo: Repository<Cliente>,
    ctx: TenantContextService,
  ) {
    super(repo, ctx);
  }
}
