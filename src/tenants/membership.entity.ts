import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
  Index,
} from 'typeorm';
import { Tenant } from './tenant.entity';
import { User } from '../users/user.entity';

/**
 * Membership = vínculo de um usuário a um Tenant (fazenda).
 * O papel (role) e as permissões são POR fazenda, permitindo que o mesmo
 * usuário participe de várias fazendas com papéis diferentes no futuro.
 * O isolamento e a autorização derivam deste vínculo — nunca de um tenantId
 * enviado pelo cliente.
 */
@Entity('memberships')
@Unique(['userId', 'tenantId'])
@Index(['tenantId'])
@Index(['userId'])
export class Membership {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  tenantId: string;

  // papel do usuário DENTRO desta fazenda
  @Column({ default: 'operador' })
  role: string;

  // permissões granulares por módulo { modulo: { ver, criar, editar, deletar } }
  @Column({ type: 'jsonb', nullable: true })
  permissoes: Record<string, any>;

  // dono/administrador principal da fazenda
  @Column({ default: false })
  isOwner: boolean;

  // ativo | convidado | suspenso
  @Column({ default: 'ativo' })
  status: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenantId' })
  tenant: Tenant;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
