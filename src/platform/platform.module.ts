import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tenant } from '../tenants/tenant.entity';
import { Membership } from '../tenants/membership.entity';
import { User } from '../users/user.entity';
import { AccessLog } from '../logs/access-log.entity';
import { PlatformService } from './platform.service';
import { PlatformController } from './platform.controller';
import { SuperAdminGuard } from '../auth/super-admin.guard';
import { SuperAdminBootstrap } from './super-admin.bootstrap';
import { PerfisModule } from '../perfis/perfis.module';
import { CategoriasModule } from '../categorias/categorias.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Tenant, Membership, User, AccessLog]),
    PerfisModule,
    CategoriasModule,
  ],
  controllers: [PlatformController],
  providers: [PlatformService, SuperAdminGuard, SuperAdminBootstrap],
})
export class PlatformModule {}
