import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Atividade } from './atividade.entity';
import { AtividadesService } from './atividades.service';
import { AtividadesController } from './atividades.controller';
import { EstoqueModule } from '../estoque/estoque.module';

@Module({
  imports: [TypeOrmModule.forFeature([Atividade]), EstoqueModule],
  providers: [AtividadesService],
  controllers: [AtividadesController],
  exports: [AtividadesService],
})
export class AtividadesModule {}
