import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('entregas_epi')
export class EntregaEpi {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  epiId: string;

  // denormalizado para manter o histórico mesmo se o EPI for excluído
  @Column({ nullable: true })
  epiNome: string;

  @Column()
  colaboradorId: string;

  @Column({ nullable: true })
  colaboradorNome: string;

  @Column({ type: 'int', default: 1 })
  quantidade: number;

  @Column({ type: 'date', default: () => 'CURRENT_DATE' })
  dataEntrega: string;

  // primeira_entrega | troca | reposicao | danificado | perdido
  @Column({ default: 'primeira_entrega' })
  motivo: string;

  @Column({ type: 'date', nullable: true })
  dataTrocaPrevista: string;

  // recebimento / ciência do colaborador (assinatura da ficha)
  @Column({ default: false })
  assinado: boolean;

  @Column({ type: 'text', nullable: true })
  observacao: string;

  // entregue | devolvido
  @Column({ default: 'entregue' })
  status: string;

  @Column({ nullable: true })
  tenantId: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
