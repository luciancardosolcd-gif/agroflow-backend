import {
  Controller, Get, Post, Put, Delete, Body, Param, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { EpisService } from './epis.service';

@ApiTags('EPIs')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('epis')
export class EpisController {
  constructor(private service: EpisService) {}

  @Get()
  findAll() { return this.service.findAllEpis(); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.service.findOneEpi(id); }

  @Post()
  @Roles('admin', 'gestor', 'operador')
  create(@Body() data: any) { return this.service.createEpi(data); }

  @Put(':id')
  @Roles('admin', 'gestor', 'operador')
  update(@Param('id') id: string, @Body() data: any) { return this.service.updateEpi(id, data); }

  @Delete(':id')
  @Roles('admin', 'gestor')
  remove(@Param('id') id: string) { return this.service.removeEpi(id); }
}
