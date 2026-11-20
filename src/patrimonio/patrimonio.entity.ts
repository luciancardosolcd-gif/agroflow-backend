import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export type TipoPatrimonio = 'MAQUINA' | 'VEICULO' | 'PIVO' | 'BENFEITORIA' | 'ESTACAO';
export type TipoMaquina = 'ADUBADOR' | 'COLHEITADEIRA' | 'OUTRO' | 'SEMEADEIRA' | 'PULVERIZADOR' | 'TRATOR';

// Silos NÃO ficam aqui — vivem na tabela `silos` (módulo Produção) e são
// exibidos junto na tela de Patrimônio. Ver producao/silo.entity.ts.

@Entity('patrimonios')
export class Patrimonio {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  tenantId: string;

  @Column()
  nome: string;

  @Column({ default: 'MAQUINA' })
  tipo: TipoPatrimonio;

  /** Apenas para tipo MAQUINA */
  @Column({ nullable: true })
  tipoMaquina: TipoMaquina;

  /** Máquina não motorizada (implemento) */
  @Column({ default: false })
  implemento: boolean;

  @Column({ nullable: true })
  modelo: string;

  /** Tag livre que faz o papel de "modelo" em silos/benfeitorias/etc */
  @Column({ nullable: true })
  agrupador: string;

  @Column({ nullable: true })
  fabricante: string;

  @Column({ nullable: true })
  numeroSerie: string;

  @Column({ nullable: true })
  anoFabricacao: string;

  /** Vida útil — em horas (máquinas) ou km (veículos) */
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  vidaUtil: number;

  @Column({ type: 'date', nullable: true })
  dataAquisicao: string;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  valorAquisicao: number;

  /** Leitura atual do horímetro (horas). Atualizada pelo último evento. */
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  horimetro: number;

  /** Leitura atual do odômetro (km) — veículos */
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  odometro: number;

  @Column({ type: 'text', nullable: true })
  observacoes: string;

  @Column({ default: false })
  arquivado: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
