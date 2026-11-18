import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Tenant = uma fazenda/conta na plataforma. É a raiz do isolamento multi-tenant:
 * todo dado de domínio pertence a exatamente um Tenant.
 */
@Entity('tenants')
export class Tenant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nome: string;

  // CNPJ/CPF do responsável pela fazenda (opcional no cadastro)
  @Column({ nullable: true })
  documento: string;

  @Column({ nullable: true })
  cidade: string;

  @Column({ nullable: true })
  estado: string;

  // trial | basico | pro | ... (plano comercial)
  @Column({ default: 'trial' })
  plano: string;

  // ativo | suspenso | cancelado
  @Column({ default: 'ativo' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
