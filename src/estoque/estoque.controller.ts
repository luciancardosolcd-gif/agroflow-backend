import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { EstoqueService } from './estoque.service';

@Controller('estoque')
export class EstoqueController {
  constructor(private svc: EstoqueService) {}

  // ── Catálogo de insumos (CRUD original) ──────────────────────────────────

  @Get()
  findAll() { return this.svc.findAll(); }

  @Get('saldos')
  getSaldos(@Query('localId') localId?: string) {
    return this.svc.getSaldos(localId);
  }

  @Get('historico')
  getHistorico(
    @Query('insumoId') insumoId: string,
    @Query('localId') localId: string,
  ) {
    return this.svc.getHistoricoItem(insumoId, localId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.svc.findOne(id); }

  @Post()
  create(@Body() data: any) { return this.svc.create(data); }

  @Put(':id')
  update(@Param('id') id: string, @Body() data: any) { return this.svc.update(id, data); }

  @Delete(':id')
  remove(@Param('id') id: string) { return this.svc.remove(id); }

  // ── Locais de Estoque ─────────────────────────────────────────────────────

  @Get('locais/lista')
  findLocais(@Query('arquivados') arquivados?: string) {
    return this.svc.findAllLocais(arquivados === 'true');
  }

  @Post('locais')
  createLocal(@Body() data: any) { return this.svc.createLocal(data); }

  @Put('locais/:id')
  updateLocal(@Param('id') id: string, @Body() data: any) {
    return this.svc.updateLocal(id, data);
  }

  @Patch('locais/:id/arquivar')
  arquivarLocal(@Param('id') id: string) { return this.svc.arquivarLocal(id); }

  @Patch('locais/:id/padrao')
  definirPadrao(@Param('id') id: string) { return this.svc.definirLocalPadrao(id); }

  @Delete('locais/:id')
  removeLocal(@Param('id') id: string) { return this.svc.removeLocal(id); }

  // ── Movimentações ─────────────────────────────────────────────────────────

  @Get('movimentacoes/lista')
  findMovimentacoes(
    @Query('dataInicio') dataInicio?: string,
    @Query('dataFim')    dataFim?:    string,
    @Query('insumoId')   insumoId?:   string,
    @Query('localId')    localId?:    string,
  ) {
    return this.svc.findMovimentacoes({ dataInicio, dataFim, insumoId, localId });
  }

  @Post('movimentacoes')
  createMovimentacao(@Body() data: any) { return this.svc.createMovimentacao(data); }

  @Put('movimentacoes/:id')
  updateMovimentacao(@Param('id') id: string, @Body() data: any) {
    return this.svc.updateMovimentacao(id, data);
  }
}
