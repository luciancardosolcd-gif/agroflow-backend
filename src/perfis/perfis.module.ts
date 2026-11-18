import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PerfilAcesso } from './perfil.entity';
import { PerfisService } from './perfis.service';
import { PerfisController } from './perfis.controller';

@Module({
  imports: [TypeOrmModule.forFeature([PerfilAcesso])],
  controllers: [PerfisController],
  providers: [PerfisService],
  exports: [PerfisService],
})
export class PerfisModule {}
