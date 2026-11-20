import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Silo } from './silo.entity';
import { ProdutoProducao } from './produto-producao.entity';
import { MovimentacaoProducao } from './movimentacao-producao.entity';
import { ProducaoService } from './producao.service';
import { ProducaoController } from './producao.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Silo, ProdutoProducao, MovimentacaoProducao])],
  providers: [ProducaoService],
  controllers: [ProducaoController],
  exports: [ProducaoService],
})
export class ProducaoModule {}
