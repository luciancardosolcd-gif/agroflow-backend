import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Estoque } from './estoque.entity';
import { TenantScopedService } from '../common/tenant-scoped.service';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class EstoqueService extends TenantScopedService<Estoque> {
  constructor(
    @InjectRepository(Estoque) repo: Repository<Estoque>,
    ctx: TenantContextService,
  ) {
    super(repo, ctx);
  }

  // mantém a ordenação por nome na listagem
  findAll() {
    return this.repo.find({ where: this.scopedWhere(), order: { nome: 'ASC' } });
  }
}
