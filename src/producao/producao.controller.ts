import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { ProducaoService } from './producao.service';

@Controller('producao')
export class ProducaoController {
  constructor(private svc: ProducaoService) {}

  // ── Saldos / Histórico ────────────────────────────────────────────────────

  @Get('saldos')
  getSaldos(@Query('siloId') siloId?: string, @Query('safraId') safraId?: string) {
    return this.svc.getSaldos({ siloId, safraId });
  }

  @Get('historico')
  getHistorico(@Query('produtoId') produtoId: string, @Query('siloId') siloId: string) {
    return this.svc.getHistoricoItem(produtoId, siloId);
  }

  // ── Silos ─────────────────────────────────────────────────────────────────

  @Get('silos')
  findSilos(@Query('arquivados') arquivados?: string) {
    return this.svc.findAllSilos(arquivados === 'true');
  }

  @Post('silos')
  createSilo(@Body() data: any) { return this.svc.createSilo(data); }

  @Put('silos/:id')
  updateSilo(@Param('id') id: string, @Body() data: any) { return this.svc.updateSilo(id, data); }

  @Patch('silos/:id/arquivar')
  arquivarSilo(@Param('id') id: string) { return this.svc.arquivarSilo(id); }

  @Delete('silos/:id')
  removeSilo(@Param('id') id: string) { return this.svc.removeSilo(id); }

  // ── Produtos de produção ──────────────────────────────────────────────────

  @Get('produtos')
  findProdutos() { return this.svc.findAllProdutos(); }

  @Post('produtos')
  createProduto(@Body() data: any) { return this.svc.createProduto(data); }

  @Put('produtos/:id')
  updateProduto(@Param('id') id: string, @Body() data: any) { return this.svc.updateProduto(id, data); }

  @Delete('produtos/:id')
  removeProduto(@Param('id') id: string) { return this.svc.removeProduto(id); }

  // ── Movimentações ─────────────────────────────────────────────────────────

  @Get('movimentacoes')
  findMovimentacoes(
    @Query('dataInicio') dataInicio?: string,
    @Query('dataFim')    dataFim?:    string,
    @Query('produtoId')  produtoId?:  string,
    @Query('siloId')     siloId?:     string,
    @Query('safraId')    safraId?:    string,
  ) {
    return this.svc.findMovimentacoes({ dataInicio, dataFim, produtoId, siloId, safraId });
  }

  @Post('movimentacoes')
  createMovimentacao(@Body() data: any) { return this.svc.createMovimentacao(data); }

  @Put('movimentacoes/:id')
  updateMovimentacao(@Param('id') id: string, @Body() data: any) { return this.svc.updateMovimentacao(id, data); }

  @Delete('movimentacoes/:id')
  removeMovimentacao(@Param('id') id: string) { return this.svc.removeMovimentacao(id); }
}
