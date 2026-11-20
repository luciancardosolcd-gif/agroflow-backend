import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Estoque } from './estoque.entity';
import { LocalEstoque } from './local-estoque.entity';
import { MovimentacaoEstoque } from './movimentacao-estoque.entity';
import { EstoqueService } from './estoque.service';
import { EstoqueController } from './estoque.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Estoque, LocalEstoque, MovimentacaoEstoque])],
  controllers: [EstoqueController],
  providers: [EstoqueService],
  exports: [EstoqueService],
})
export class EstoqueModule {}
