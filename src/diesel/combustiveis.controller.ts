import { Controller, Get, Post, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { DieselService } from './diesel.service';

@ApiTags('Diesel - Combustíveis')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('combustiveis')
export class CombustiveisController {
  constructor(private service: DieselService) {}

  @Get()
  findAll() { return this.service.findAllCombustiveis(); }

  @Post()
  @Roles('admin', 'gestor')
  create(@Body() data: any) { return this.service.createCombustivel(data); }

  @Delete(':id')
  @Roles('admin', 'gestor')
  remove(@Param('id') id: string) { return this.service.removeCombustivel(id); }
}
