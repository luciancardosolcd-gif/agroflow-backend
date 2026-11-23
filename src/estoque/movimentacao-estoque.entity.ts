import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export type TipoMovimentacao = 'ENTRADA' | 'SAIDA' | 'TRANSFERENCIA' | 'AJUSTE';

@Entity('movimentacoes_estoque')
export class MovimentacaoEstoque {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  tenantId: string;

  @Column()
  tipo: TipoMovimentacao;

  /** FK para estoques.id (catálogo de insumos) */
  @Column()
  insumoId: string;

  /** Local de origem — obrigatório para SAIDA e TRANSFERENCIA */
  @Column({ nullable: true })
  localOrigemId: string;

  /** Local de destino — obrigatório para ENTRADA, TRANSFERENCIA e AJUSTE */
  @Column({ nullable: true })
  localDestinoId: string;

  /** Sempre positivo. Para AJUSTE negativo, usar quantidade negativa. */
  @Column({ type: 'decimal', precision: 14, scale: 4 })
  quantidade: number;

  @Column({ type: 'decimal', precision: 14, scale: 4, nullable: true })
  valorUnitario: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  valorTotal: number;

  @Column({ type: 'date' })
  data: string;

  @Column({ type: 'text', nullable: true })
  notas: string;

  /** Quando a movimentação foi gerada por baixa automática de uma atividade */
  @Column({ nullable: true })
  atividadeId: string;

  /** Quando a movimentação foi gerada por baixa de uma manutenção de patrimônio */
  @Column({ nullable: true })
  manutencaoId: string;

  /** Fornecedor da entrada (compra) — relevante para ENTRADA */
  @Column({ nullable: true })
  fornecedorId: string;

  @Column({ nullable: true })
  fornecedorNome: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
