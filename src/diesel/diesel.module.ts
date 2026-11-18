import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TanqueDiesel } from './tanque-diesel.entity';
import { CompraDiesel } from './compra-diesel.entity';
import { Abastecimento } from './abastecimento.entity';
import { DieselService } from './diesel.service';
import { TanquesDieselController } from './tanques-diesel.controller';
import { ComprasDieselController } from './compras-diesel.controller';
import { AbastecimentosController } from './abastecimentos.controller';

@Module({
  imports: [TypeOrmModule.forFeature([TanqueDiesel, CompraDiesel, Abastecimento])],
  controllers: [TanquesDieselController, ComprasDieselController, AbastecimentosController],
  providers: [DieselService],
  exports: [DieselService],
})
export class DieselModule {}
