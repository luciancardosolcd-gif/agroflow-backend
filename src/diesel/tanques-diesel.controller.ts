import {
  Controller, Get, Post, Put, Delete, Body, Param, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { DieselService } from './diesel.service';

@ApiTags('Diesel - Tanques')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('tanques-diesel')
export class TanquesDieselController {
  constructor(private service: DieselService) {}

  @Get()
  findAll() { return this.service.findAllTanques(); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.service.findOneTanque(id); }

  @Post()
  @Roles('admin', 'gestor')
  create(@Body() data: any) { return this.service.createTanque(data); }

  @Put(':id')
  @Roles('admin', 'gestor')
  update(@Param('id') id: string, @Body() data: any) { return this.service.updateTanque(id, data); }

  @Delete(':id')
  @Roles('admin', 'gestor')
  remove(@Param('id') id: string) { return this.service.removeTanque(id); }
}
