import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { PatrimonioService } from './patrimonio.service';

@Controller('patrimonios')
export class PatrimonioController {
  constructor(private svc: PatrimonioService) {}

  @Get()
  findAll(@Query('arquivados') arquivados?: string) {
    return this.svc.findAll(arquivados === 'true');
  }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.svc.findOne(id); }

  @Post()
  create(@Body() data: any) { return this.svc.create(data); }

  @Put(':id')
  update(@Param('id') id: string, @Body() data: any) { return this.svc.update(id, data); }

  @Patch(':id/arquivar')
  arquivar(@Param('id') id: string) { return this.svc.arquivar(id); }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.svc.remove(id); }
}
