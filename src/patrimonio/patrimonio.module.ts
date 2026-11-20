import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Patrimonio } from './patrimonio.entity';
import { ManutencaoPatrimonio } from './manutencao.entity';
import { AlertaManutencao } from './alerta-manutencao.entity';
import { PatrimonioService } from './patrimonio.service';
import { EventosService } from './eventos.service';
import { PatrimonioController } from './patrimonio.controller';
import { EventosController } from './eventos.controller';
import { EstoqueModule } from '../estoque/estoque.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Patrimonio, ManutencaoPatrimonio, AlertaManutencao]),
    EstoqueModule,
  ],
  providers: [PatrimonioService, EventosService],
  controllers: [PatrimonioController, EventosController],
  exports: [PatrimonioService],
})
export class PatrimonioModule {}
