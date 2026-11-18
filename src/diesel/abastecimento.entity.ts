import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

// Abastecimento (saída) de uma máquina a partir de um tanque
@Entity('abastecimentos')
export class Abastecimento {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  tanqueId: string;

  @Column()
  maquinarioId: string;

  @Column({ nullable: true })
  maquinarioNome: string;

  @Column({ nullable: true })
  operadorId: string;

  @Column({ nullable: true })
  operadorNome: string;

  @Column({ type: 'date', default: () => 'CURRENT_DATE' })
  data: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  litros: number;

  @Column({ type: 'decimal', precision: 10, scale: 4, nullable: true })
  precoLitro: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  valorTotal: number;

  // horimetro (horas) | hodometro (km)
  @Column({ default: 'horimetro' })
  tipoMedidor: string;

  // leitura do horímetro/hodômetro no momento do abastecimento
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  medidor: number;

  // consumo calculado: litros por hora (ou por km) desde o último abastecimento
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  consumo: number;

  @Column({ nullable: true })
  safraId: string;

  @Column({ type: 'text', nullable: true })
  observacao: string;

  @Column({ nullable: true })
  tenantId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
