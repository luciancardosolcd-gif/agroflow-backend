import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { DashboardService } from './dashboard.service';
import { FiltroDashboardDto } from '../dto/filtro-dashboard.dto';
import { RolesGuard } from '../../auth/roles.guard';

@ApiTags('Financeiro - Dashboard')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('fin-dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  buscarTodosDados(@Query() filtro: FiltroDashboardDto) {
    return this.dashboardService.buscarTodosDados(filtro);
  }

  @Get('resumo')
  buscarResumo(@Query() filtro: FiltroDashboardDto) {
    return this.dashboardService.buscarResumo(filtro);
  }

  @Get('despesas-por-categoria')
  buscarDespesasPorCategoria(@Query() filtro: FiltroDashboardDto) {
    return this.dashboardService.buscarDespesasPorCategoria(filtro);
  }

  @Get('evolucao-mensal')
  buscarEvolucaoMensal(@Query() filtro: FiltroDashboardDto) {
    return this.dashboardService.buscarEvolucaoMensal(filtro);
  }

  @Get('recentes')
  buscarLancamentosRecentes(@Query() filtro: FiltroDashboardDto) {
    return this.dashboardService.buscarLancamentosRecentes(filtro);
  }
}
