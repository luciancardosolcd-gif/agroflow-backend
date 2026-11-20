import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export type TipoInsumo = 'DEFENSIVO' | 'FERTILIZANTE' | 'SEMENTE' | 'COMBUSTIVEL' | 'ITEM';

@Entity('estoque')
export class Estoque {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nome: string;

  @Column({ nullable: true })
  descricao: string;

  /** Tipo/categoria do insumo — base para agrupamento na aba Estoque */
  @Column({ default: 'ITEM' })
  tipo: TipoInsumo;

  /** Mantido para compatibilidade; saldo real vem das movimentações */
  @Column('decimal', { precision: 10, scale: 2, default: 0 })
  quantidade: number;

  @Column({ nullable: true })
  unidade: string;

  @Column({ nullable: true })
  lote: string;

  @Column({ nullable: true, type: 'date' })
  vencimento: Date;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  valorUnitario: number;

  @Column({ nullable: true })
  categoria: string;

  @Column({ default: 'ativo' })
  status: string;

  @Column({ nullable: true })
  tenantId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
