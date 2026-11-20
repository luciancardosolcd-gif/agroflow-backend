import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('tanques_diesel')
export class TanqueDiesel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nome: string;

  /** Combustível que o tanque armazena (ref. catálogo de combustíveis) */
  @Column({ nullable: true })
  combustivelId: string;

  @Column({ nullable: true })
  combustivelNome: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  capacidade: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  saldoAtual: number;

  @Column({ nullable: true })
  localizacao: string;

  // alerta de nível baixo (litros)
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  estoqueMinimo: number;

  @Column({ default: 'ativo' })
  status: string;

  @Column({ nullable: true })
  tenantId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
