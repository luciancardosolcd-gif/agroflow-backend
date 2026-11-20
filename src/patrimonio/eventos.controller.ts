import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { EventosService } from './eventos.service';

@Controller('patrimonios')
export class EventosController {
  constructor(private svc: EventosService) {}

  // ── Manutenções ────────────────────────────────────────────────────────────

  @Get('manutencoes/lista')
  findManutencoes(
    @Query('patrimonioId') patrimonioId?: string,
    @Query('dataInicio') dataInicio?: string,
    @Query('dataFim') dataFim?: string,
  ) {
    return this.svc.findManutencoes({ patrimonioId, dataInicio, dataFim });
  }

  @Post('manutencoes')
  createManutencao(@Body() data: any) { return this.svc.createManutencao(data); }

  @Put('manutencoes/:id')
  updateManutencao(@Param('id') id: string, @Body() data: any) { return this.svc.updateManutencao(id, data); }

  @Delete('manutencoes/:id')
  removeManutencao(@Param('id') id: string) { return this.svc.removeManutencao(id); }

  // ── Alertas ────────────────────────────────────────────────────────────────

  @Get('alertas/lista')
  findAlertas(@Query('patrimonioId') patrimonioId?: string) {
    return this.svc.findAlertas(patrimonioId);
  }

  @Post('alertas')
  createAlerta(@Body() data: any) { return this.svc.createAlerta(data); }

  @Put('alertas/:id')
  updateAlerta(@Param('id') id: string, @Body() data: any) { return this.svc.updateAlerta(id, data); }

  @Delete('alertas/:id')
  removeAlerta(@Param('id') id: string) { return this.svc.removeAlerta(id); }
}
