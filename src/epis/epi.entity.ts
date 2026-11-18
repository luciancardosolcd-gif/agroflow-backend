import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('epis')
export class Epi {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nome: string;

  // luva | bota | oculos | protetor_auricular | respirador | capacete | ...
  @Column({ nullable: true })
  categoria: string;

  // Certificado de Aprovação (CA)
  @Column({ nullable: true })
  ca: string;

  @Column({ nullable: true })
  fabricante: string;

  @Column({ type: 'date', nullable: true })
  validadeCA: string;

  // Vida útil em dias — usada para calcular a próxima troca na entrega
  @Column({ type: 'int', nullable: true })
  vidaUtilDias: number;

  @Column({ type: 'int', default: 0 })
  quantidadeEstoque: number;

  @Column({ type: 'int', nullable: true })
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
