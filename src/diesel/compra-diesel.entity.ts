import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

// Entrada de diesel (compra) que enche o tanque
@Entity('compras_diesel')
export class CompraDiesel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  tanqueId: string;

  @Column({ nullable: true })
  tanqueNome: string;

  @Column({ type: 'date', default: () => 'CURRENT_DATE' })
  data: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  litros: number;

  @Column({ type: 'decimal', precision: 10, scale: 4, nullable: true })
  precoLitro: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  valorTotal: number;

  /** Fornecedor (texto livre legado) */
  @Column({ nullable: true })
  fornecedor: string;

  /** Fornecedor vinculado ao cadastro */
  @Column({ nullable: true })
  fornecedorId: string;

  @Column({ nullable: true })
  notaFiscal: string;

  @Column({ type: 'text', nullable: true })
  observacao: string;

  @Column({ nullable: true })
  tenantId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
