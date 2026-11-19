import { Controller, Get, Post, Patch, Body, Param, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PlatformService } from './platform.service';
import { SuperAdminGuard } from '../auth/super-admin.guard';

/**
 * Painel administrativo GLOBAL da plataforma. Só o super admin acessa
 * (SuperAdminGuard). A autenticação JWT é garantida pelo guard global.
 */
@ApiTags('Platform (Super Admin)')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard)
@Controller('platform')
export class PlatformController {
  constructor(private readonly service: PlatformService) {}

  @Get('tenants')
  listar() {
    return this.service.listarTenants();
  }

  @Get('tenants/:id')
  getOne(@Param('id') id: string) {
    return this.service.getTenant(id);
  }

  @Post('tenants')
  criar(@Body() data: any, @Request() req: any) {
    return this.service.criarTenant(data, { userId: req.user.userId, email: req.user.email });
  }

  @Patch('tenants/:id')
  atualizar(@Param('id') id: string, @Body() data: any, @Request() req: any) {
    return this.service.atualizarTenant(id, data, { userId: req.user.userId, email: req.user.email });
  }
}
