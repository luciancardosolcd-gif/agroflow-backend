import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Epi } from './epi.entity';
import { EntregaEpi } from './entrega-epi.entity';
import { EpisService } from './epis.service';
import { EpisController } from './epis.controller';
import { EntregasEpiController } from './entregas-epi.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Epi, EntregaEpi])],
  controllers: [EpisController, EntregasEpiController],
  providers: [EpisService],
  exports: [EpisService],
})
export class EpisModule {}
