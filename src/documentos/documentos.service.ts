import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Documento } from './documento.entity';
import { TenantScopedService } from '../common/tenant-scoped.service';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class DocumentosService extends TenantScopedService<Documento> {
  constructor(
    @InjectRepository(Documento) repo: Repository<Documento>,
    ctx: TenantContextService,
  ) {
    super(repo, ctx);
  }
}
