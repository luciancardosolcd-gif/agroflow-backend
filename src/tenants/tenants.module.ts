import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { Tenant } from './tenant.entity';
import { Membership } from './membership.entity';
import { TenantContextService } from './tenant-context.service';
import { TenantGuard } from './tenant.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

/**
 * Núcleo multi-tenant. Registra a autenticação e o isolamento como guards
 * GLOBAIS (fail-closed): toda rota exige JWT (exceto @Public) e um contexto
 * de fazenda válido. Exporta o TenantContextService para os módulos de domínio.
 */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Tenant, Membership])],
  providers: [
    TenantContextService,
    TenantGuard,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: TenantGuard },
  ],
  exports: [TenantContextService, TypeOrmModule],
})
export class TenantsModule {}
