import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { AtividadesService } from './atividades.service';

@Controller('atividades')
export class AtividadesController {
  constructor(private readonly svc: AtividadesService) {}

  @Get()
  findAll(
    @Query('safraId') safraId?: string,
    @Query('status') status?: string,
    @Query('tipo') tipo?: string,
  ) {
    return this.svc.findAll({ safraId, status, tipo });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Post()
  create(@Body() body: any) {
    return this.svc.create(body);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.svc.update(id, body);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body('status') status: any) {
    return this.svc.updateStatus(id, status);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.svc.remove(id);
  }
}
