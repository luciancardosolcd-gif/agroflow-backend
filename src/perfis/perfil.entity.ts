import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('perfis_acesso')
export class PerfilAcesso {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nome: string;

  @Column({ type: 'text', nullable: true })
  descricao: string;

  // 'padrao' = perfil de sistema (imutável, só visualizar/copiar) | 'personalizado'
  @Column({ default: 'personalizado' })
  tipo: string;

  // 'ativo' | 'inativo'
  @Column({ default: 'ativo' })
  status: string;

  // Mesma forma do User.permissoes: { modulo: { ver, criar, editar, deletar } }
  @Column({ type: 'jsonb', default: {} })
  permissoes: Record<string, any>;

  @Column({ nullable: true })
  tenantId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
