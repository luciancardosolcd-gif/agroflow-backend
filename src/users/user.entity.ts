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

  // Papel de PLATAFORMA (dono do SaaS): acesso global explícito e auditável.
  // NÃO deriva da ausência de tenant — é diferente do admin de uma fazenda.
  @Column({ default: false })
  isSuperAdmin: boolean;

  @Column({ nullable: true })
  avatar: string;

  // LEGADO: vínculo direto usuário→fazenda. Será substituído por Membership
  // (memberships). Mantido durante a migração para backfill; não usar em código novo.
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
