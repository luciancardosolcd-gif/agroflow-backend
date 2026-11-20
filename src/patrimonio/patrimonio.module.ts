import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Patrimonio } from './patrimonio.entity';
import { PatrimonioService } from './patrimonio.service';
import { PatrimonioController } from './patrimonio.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Patrimonio])],
  providers: [PatrimonioService],
  controllers: [PatrimonioController],
  exports: [PatrimonioService],
})
export class PatrimonioModule {}
