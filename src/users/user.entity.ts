import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nome: string;

  @Column({ unique: true })
  email: string;

  @Column()
  senhaHash: string;

  @Column({ nullable: true })
  telefone: string;

  @Column({ default: 'operador' })
  perfil: string;

  // Perfil de acesso (template de permissões) aplicado ao colaborador
  @Column({ nullable: true })
  perfilAcessoId: string;

  @Column({ default: 'ativo' })
  status: string;

  @Column({ nullable: true })
  avatar: string;

  @Column({ nullable: true })
  tenantId: string;

  @Column({ nullable: true, type: 'timestamp' })
  dataExpiracao: Date;

  @Column({ nullable: true })
  ultimoAcesso: Date;

  @Column({ nullable: true, type: 'jsonb' })
  permissoes: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
