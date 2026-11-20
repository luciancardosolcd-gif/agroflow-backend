import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('produtos_producao')
export class ProdutoProducao {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  tenantId: string;

  @Column()
  nome: string;

  /** Cultura/categoria (milho, soja, sorgo, gado, silagem…) — base de agrupamento visual */
  @Column({ nullable: true })
  cultura: string;

  @Column({ default: 'kg' })
  unidade: string;

  @Column({ default: 'ativo' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
