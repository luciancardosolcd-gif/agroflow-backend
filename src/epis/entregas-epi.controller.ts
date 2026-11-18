import {
  Controller, Get, Post, Put, Delete, Body, Param, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { EpisService } from './epis.service';

@ApiTags('Entregas de EPI')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('entregas-epi')
export class EntregasEpiController {
  constructor(private service: EpisService) {}

  @Get()
  findAll() { return this.service.findAllEntregas(); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.service.findOneEntrega(id); }

  @Post()
  @Roles('admin', 'gestor', 'operador')
  create(@Body() data: any) { return this.service.createEntrega(data); }

  @Put(':id')
  @Roles('admin', 'gestor', 'operador')
  update(@Param('id') id: string, @Body() data: any) { return this.service.updateEntrega(id, data); }

  @Delete(':id')
  @Roles('admin', 'gestor')
  remove(@Param('id') id: string) { return this.service.removeEntrega(id); }
}
