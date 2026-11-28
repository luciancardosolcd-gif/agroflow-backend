import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { FinanceiroModule } from './financeiro/financeiro.module';
import { ContratosModule } from './contratos/contratos.module';
import { EstoqueModule } from './estoque/estoque.module';
import { ClientesModule } from './clientes/clientes.module';
import { FornecedoresModule } from './fornecedores/fornecedores.module';
import { MaquinariosModule } from './maquinarios/maquinarios.module';
import { DocumentosModule } from './documentos/documentos.module';
import { CategoriasModule } from './categorias/categorias.module';
import { PropriedadesModule } from './propriedades/propriedades.module';
import { SafrasModule } from './safras/safras.module';
import { LogsModule } from './logs/logs.module';
import { CotacoesInsumosModule } from './cotacoes-insumos/cotacoes-insumos.module';
import { TalhoesModule } from './talhoes/talhoes.module';
import { RegistrosClimaticosModule } from './registros-climaticos/registros-climaticos.module';
import { PerfisModule } from './perfis/perfis.module';
import { EpisModule } from './epis/epis.module';
import { DieselModule } from './diesel/diesel.module';
import { TenantsModule } from './tenants/tenants.module';
import { PlatformModule } from './platform/platform.module';
import { AtividadesModule } from './atividades/atividades.module';
import { ProducaoModule } from './producao/producao.module';
import { PatrimonioModule } from './patrimonio/patrimonio.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => {
        const dbUrl = new URL(config.get('DATABASE_URL'));
        // SSL off para conexões locais e para a rede interna do Railway
        // (*.railway.internal não suporta SSL). Ligado para bancos externos.
        // Pode forçar via env PGSSL=on|off se precisar.
        const host = dbUrl.hostname;
        const semSsl =
          host === 'localhost' || host === '127.0.0.1' || host.endsWith('.railway.internal');
        const pgssl = (config.get('PGSSL') || '').toLowerCase();
        const usarSsl = pgssl === 'on' ? true : pgssl === 'off' ? false : !semSsl;
        return {
          type: 'postgres',
          host: dbUrl.hostname,
          port: parseInt(dbUrl.port),
          username: decodeURIComponent(dbUrl.username),
          password: decodeURIComponent(dbUrl.password),
          database: dbUrl.pathname.replace('/', ''),
          ssl: usarSsl ? { rejectUnauthorized: false } : false,
          // Schema evolui por MIGRATIONS, nunca por synchronize.
          synchronize: false,
          // Aplica migrations pendentes automaticamente no boot (deploy).
          // Idempotente: num banco já migrado, não roda nada (checa a tabela migrations).
          migrationsRun: true,
          logging: false,
          schema: 'public',
          entities: [__dirname + '/**/*.entity{.ts,.js}'],
          migrations: [__dirname + '/migrations/*{.ts,.js}'],
          retryAttempts: 30,
          retryDelay: 5000,
        };
      },
      inject: [ConfigService],
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    AuthModule,
    UsersModule,
    FinanceiroModule,
    ContratosModule,
    EstoqueModule,
    ClientesModule,
    FornecedoresModule,
    MaquinariosModule,
    DocumentosModule,
    CategoriasModule,
    PropriedadesModule,
    SafrasModule,
    LogsModule,
    CotacoesInsumosModule,
    TalhoesModule,
    RegistrosClimaticosModule,
    PerfisModule,
    EpisModule,
    DieselModule,
    TenantsModule,
    PlatformModule,
    AtividadesModule,
    ProducaoModule,
    PatrimonioModule,
  ],
})
export class AppModule {}
