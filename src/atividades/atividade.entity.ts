import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn,
} from 'typeorm';

export type TipoAtividade =
  | 'PREPARO_SOLO' | 'TRATAMENTO_SEMENTE' | 'PLANTIO'
  | 'FERTILIZACAO' | 'APLICACAO' | 'COLHEITA'
  | 'MONITORAMENTO' | 'OUTRO';

export type StatusAtividade = 'A_FAZER' | 'EM_PROGRESSO' | 'REVISAR' | 'CONCLUIDA';

export interface AtividadeTalhao {
  talhaoId: string;
  nome: string;
  percentual: number;   // 0-100
  hectares: number;
}

export interface AtividadeInsumo {
  /** Vínculo ao catálogo de estoque (opcional). Quando presente + localEstoqueId, dá baixa ao concluir. */
  insumoId?: string;
  /** Local de estoque de onde a baixa será feita ao concluir a atividade */
  localEstoqueId?: string;
  nome: string;
  unidade: string;
  dosePorHa: number;
  total: number;
}

export interface AtividadeMaquinario {
  maquinarioId: string;
  nome: string;
}

export interface AtividadeEquipe {
  userId: string;
  nome: string;
}

@Entity('atividades')
export class Atividade {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  tenantId: string;

  @Column({ nullable: true })
  safraId: string;

  @Column({ nullable: true })
  safraNome: string;

  /** Código sequencial dentro da safra, ex: 1 → exibido como #001 */
  @Column({ default: 1 })
  codigo: number;

  @Column()
  tipo: TipoAtividade;

  @Column({ nullable: true })
  operacao: string;

  @Column({ default: 'REALIZACAO' })
  kind: 'PLANEJAMENTO' | 'REALIZACAO';

  @Column({ default: 'A_FAZER' })
  status: StatusAtividade;

  @Column({ type: 'date', nullable: true })
  dataInicio: string;

  @Column({ type: 'date', nullable: true })
  dataFim: string;

  @Column({ type: 'jsonb', default: [] })
  talhoes: AtividadeTalhao[];

  @Column({ type: 'jsonb', default: [] })
  insumos: AtividadeInsumo[];

  @Column({ type: 'jsonb', default: [] })
  maquinarios: AtividadeMaquinario[];

  @Column({ type: 'jsonb', default: [] })
  equipe: AtividadeEquipe[];

  @Column({ type: 'text', nullable: true })
  notas: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
