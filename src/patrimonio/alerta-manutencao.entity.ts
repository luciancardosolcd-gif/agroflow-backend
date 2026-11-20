import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export type ModoAlerta = 'HORIMETRO' | 'DATA';

@Entity('alertas_manutencao')
export class AlertaManutencao {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  tenantId: string;

  @Column()
  patrimonioId: string;

  @Column({ type: 'text' })
  mensagem: string;

  @Column({ default: 'HORIMETRO' })
  modo: ModoAlerta;

  @Column({ default: false })
  recorrente: boolean;

  /** Intervalo em horas (modo HORIMETRO) */
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  periodoH: number;

  /** Horímetro da última manutenção feita */
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  ultimoHorimetro: number;

  /** Alvo = ultimoHorimetro + periodoH (persistido para facilitar leitura) */
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  alvoHorimetro: number;

  /** Data-alvo (modo DATA) */
  @Column({ type: 'date', nullable: true })
  dataAlvo: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
