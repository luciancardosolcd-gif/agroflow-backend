import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export type AcaoProducao =
  | 'COLHEITA'      // entrada no silo (ligada à safra)
  | 'MOVIMENTACAO'  // transferência entre silos
  | 'VENDA'         // saída por venda
  | 'REMESSA'       // saída para contrato
  | 'AJUSTE';       // acerto manual de saldo

@Entity('movimentacoes_producao')
export class MovimentacaoProducao {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  tenantId: string;

  @Column()
  acao: AcaoProducao;

  @Column()
  produtoId: string;

  @Column({ nullable: true })
  safraId: string;

  /** Nome da safra denormalizado para exibição e agrupamento */
  @Column({ nullable: true })
  safraNome: string;

  @Column({ nullable: true })
  siloOrigemId: string;

  @Column({ nullable: true })
  siloDestinoId: string;

  @Column({ type: 'decimal', precision: 16, scale: 4 })
  quantidade: number;

  @Column({ type: 'decimal', precision: 16, scale: 4, nullable: true })
  valorUnitario: number;

  @Column({ type: 'decimal', precision: 16, scale: 2, nullable: true })
  valorTotal: number;

  @Column({ type: 'date' })
  data: string;

  @Column({ type: 'text', nullable: true })
  notas: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
