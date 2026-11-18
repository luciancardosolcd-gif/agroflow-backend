import {
  Controller, Get, Post, Delete, Body, Param, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { DieselService } from './diesel.service';

@ApiTags('Diesel - Entradas')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('compras-diesel')
export class ComprasDieselController {
  constructor(private service: DieselService) {}

  @Get()
  findAll() { return this.service.findAllCompras(); }

  @Post()
  @Roles('admin', 'gestor', 'operador')
  create(@Body() data: any) { return this.service.createCompra(data); }

  @Delete(':id')
  @Roles('admin', 'gestor')
  remove(@Param('id') id: string) { return this.service.removeCompra(id); }
}
