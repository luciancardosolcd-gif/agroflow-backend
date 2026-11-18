import {
  Controller, Get, Post, Delete, Body, Param, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { DieselService } from './diesel.service';

@ApiTags('Diesel - Abastecimentos')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('abastecimentos')
export class AbastecimentosController {
  constructor(private service: DieselService) {}

  @Get()
  findAll() { return this.service.findAllAbastecimentos(); }

  @Post()
  @Roles('admin', 'gestor', 'operador')
  create(@Body() data: any) { return this.service.createAbastecimento(data); }

  @Delete(':id')
  @Roles('admin', 'gestor')
  remove(@Param('id') id: string) { return this.service.removeAbastecimento(id); }
}
