import { Injectable, OnModuleInit, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PerfilAcesso } from './perfil.entity';

// Módulos reais do AgroFlow (mesma lista usada no frontend)
const MODULOS = [
  'financeiro', 'estoque', 'clientes', 'contratos',
  'fornecedores', 'maquinarios', 'documentos', 'produtor', 'relatorios',
];

type Acoes = { ver: boolean; criar: boolean; editar: boolean; deletar: boolean };
const A = (ver = false, criar = false, editar = false, deletar = false): Acoes => ({ ver, criar, editar, deletar });

// Monta um objeto de permissões a partir de um mapa parcial (módulos ausentes = tudo false)
function montar(mapa: Record<string, Acoes>): Record<string, Acoes> {
  return MODULOS.reduce((acc, m) => ({ ...acc, [m]: mapa[m] || A() }), {} as Record<string, Acoes>);
}

const TODOS_FULL = MODULOS.reduce((acc, m) => {
  if (m === 'relatorios') acc[m] = A(true, false, false, false);
  else if (m === 'produtor') acc[m] = A(true, true, true, false);
  else acc[m] = A(true, true, true, true);
  return acc;
}, {} as Record<string, Acoes>);

@Injectable()
export class PerfisService implements OnModuleInit {
  constructor(
    @InjectRepository(PerfilAcesso)
    private readonly repo: Repository<PerfilAcesso>,
  ) {}

  async onModuleInit() {
    const count = await this.repo.count();
    if (count === 0) await this.seed();
  }

  private async seed() {
    const seeds: Partial<PerfilAcesso>[] = [
      {
        nome: 'Proprietário',
        descricao: 'Acesso total à propriedade e ao administrativo. Pode gerenciar a equipe e os perfis de acesso.',
        permissoes: TODOS_FULL,
      },
      {
        nome: 'Gerente',
        descricao: 'Acesso total à propriedade. Pode gerenciar a equipe.',
        permissoes: TODOS_FULL,
      },
      {
        nome: 'Financeiro',
        descricao: 'Gerencia lançamentos financeiros, contratos e fornecedores.',
        permissoes: montar({
          financeiro: A(true, true, true, true),
          contratos: A(true, true, true, false),
          fornecedores: A(true, true, true, false),
          clientes: A(true, false, false, false),
          relatorios: A(true, false, false, false),
        }),
      },
      {
        nome: 'Financeiro operacional',
        descricao: 'Faz lançamentos de receitas e despesas, mas não pode excluir.',
        permissoes: montar({
          financeiro: A(true, true, true, false),
          relatorios: A(true, false, false, false),
        }),
      },
      {
        nome: 'Agronômico',
        descricao: 'Gerencia safras, talhões, operações de campo e estoque de insumos.',
        permissoes: montar({
          produtor: A(true, true, true, false),
          estoque: A(true, true, true, false),
          maquinarios: A(true, false, false, false),
          documentos: A(true, false, false, false),
          relatorios: A(true, false, false, false),
        }),
      },
      {
        nome: 'Operacional',
        descricao: 'Registra atividades e movimentações operacionais, com edição limitada.',
        permissoes: montar({
          produtor: A(true, true, true, false),
          estoque: A(true, true, false, false),
          maquinarios: A(true, false, false, false),
          relatorios: A(true, false, false, false),
        }),
      },
      {
        nome: 'Estoque',
        descricao: 'Gerencia estoque, almoxarifado e movimentações.',
        permissoes: montar({
          estoque: A(true, true, true, true),
          maquinarios: A(true, false, false, false),
          fornecedores: A(true, false, false, false),
          relatorios: A(true, false, false, false),
        }),
      },
      {
        nome: 'Monitor',
        descricao: 'Apenas visualiza áreas, safras e estoque.',
        permissoes: montar({
          produtor: A(true, false, false, false),
          estoque: A(true, false, false, false),
          relatorios: A(true, false, false, false),
        }),
      },
    ];

    for (const seed of seeds) {
      await this.repo.save(this.repo.create({ ...seed, tipo: 'padrao', status: 'ativo' }));
    }
  }

  findAll(status?: string) {
    const where = status ? { status } : {};
    return this.repo.find({ where, order: { tipo: 'ASC', nome: 'ASC' } });
  }

  async findOne(id: string) {
    const perfil = await this.repo.findOne({ where: { id } });
    if (!perfil) throw new NotFoundException('Perfil de acesso não encontrado');
    return perfil;
  }

  create(data: Partial<PerfilAcesso>) {
    // Perfis criados pelo usuário são sempre personalizados
    return this.repo.save(this.repo.create({ ...data, tipo: 'personalizado' }));
  }

  async update(id: string, data: Partial<PerfilAcesso>) {
    const perfil = await this.findOne(id);
    if (perfil.tipo === 'padrao') {
      throw new BadRequestException('Perfis padrão não podem ser editados. Use "Copiar" para criar um personalizado.');
    }
    const { tipo, ...rest } = data; // não permite trocar o tipo
    return this.repo.save(this.repo.merge(perfil, rest));
  }

  async remove(id: string) {
    const perfil = await this.findOne(id);
    if (perfil.tipo === 'padrao') {
      throw new BadRequestException('Perfis padrão não podem ser excluídos.');
    }
    return this.repo.delete(id);
  }
}
