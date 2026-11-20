import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export interface ManutencaoItem {
  insumoId: string;
  nome: string;
  quantidade: number;
  unidade: string;
}

export interface ManutencaoRateio {
  safraId: string;
  safraNome: string;
  percentual: number;
}

@Entity('manutencoes_patrimonio')
export class ManutencaoPatrimonio {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  tenantId: string;

  @Column()
  patrimonioId: string;

  @Column({ type: 'date' })
  data: string;

  @Column({ nullable: true })
  responsavelId: string;

  @Column({ nullable: true })
  responsavelNome: string;

  /** Leitura do horímetro no momento da manutenção */
  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  horimetro: number;

  /** Peças/óleo/itens consumidos (do catálogo de insumos) */
  @Column({ type: 'jsonb', default: [] })
  itens: ManutencaoItem[];

  /** Local de estoque de onde sai a baixa dos itens */
  @Column({ nullable: true })
  localEstoqueId: string;

  /** Rateio do custo por safra (apropriação) */
  @Column({ type: 'jsonb', default: [] })
  rateio: ManutencaoRateio[];

  /** Custo total calculado (Σ quantidade × preço de referência do catálogo) */
  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  custoTotal: number;

  @Column({ type: 'text', nullable: true })
  observacoes: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
