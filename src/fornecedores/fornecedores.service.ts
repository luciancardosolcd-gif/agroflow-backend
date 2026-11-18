import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Fornecedor } from './fornecedor.entity';
import { TenantScopedService } from '../common/tenant-scoped.service';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class FornecedoresService extends TenantScopedService<Fornecedor> {
  constructor(
    @InjectRepository(Fornecedor) repo: Repository<Fornecedor>,
    ctx: TenantContextService,
  ) {
    super(repo, ctx);
  }
}
