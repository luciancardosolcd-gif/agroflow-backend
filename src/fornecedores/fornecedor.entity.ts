import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export type TipoPessoa = 'FISICA' | 'JURIDICA';

@Entity('fornecedores')
export class Fornecedor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  tenantId: string;

  // ── Informações gerais ──────────────────────────────────────────────
  @Column({ default: 'JURIDICA' })
  tipoPessoa: TipoPessoa;

  /** Apelido / nome de identificação (obrigatório) */
  @Column()
  nome: string;

  /** Nome/razão fiscal (usado em NF-e) */
  @Column({ nullable: true })
  nomeFiscal: string;

  @Column({ nullable: true })
  cpfCnpj: string;

  // ── Inscrição estadual ──────────────────────────────────────────────
  @Column({ nullable: true })
  inscricaoEstadualIndicador: string;

  @Column({ nullable: true })
  inscricaoEstadual: string;

  // ── Contato ─────────────────────────────────────────────────────────
  @Column({ nullable: true })
  telefone: string;

  @Column({ nullable: true })
  email: string;

  /** E-mails adicionais (recebem cópia da NF-e) — até 5 */
  @Column({ type: 'jsonb', default: [] })
  emailsAdicionais: string[];

  // ── Endereço ────────────────────────────────────────────────────────
  @Column({ nullable: true, default: 'Brasil' })
  pais: string;

  @Column({ nullable: true })
  cep: string;

  @Column({ nullable: true })
  estado: string;

  @Column({ nullable: true })
  cidade: string;

  @Column({ nullable: true })
  bairro: string;

  @Column({ nullable: true })
  logradouro: string;

  @Column({ nullable: true })
  numero: string;

  @Column({ nullable: true })
  complemento: string;

  /** Endereço livre legado (mantido para compatibilidade) */
  @Column({ nullable: true })
  endereco: string;

  // ── Outras ──────────────────────────────────────────────────────────
  @Column({ type: 'text', nullable: true })
  observacoes: string;

  @Column({ default: 'ativo' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
