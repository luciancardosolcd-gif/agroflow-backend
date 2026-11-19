import {
  Controller, Get, Post, Put, Delete, Body, Param, UseGuards,
  BadRequestException, ConflictException, ForbiddenException, NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { User } from './user.entity';
import { Membership } from '../tenants/membership.entity';
import { TenantContextService } from '../tenants/tenant-context.service';
import * as bcrypt from 'bcryptjs';

/**
 * Equipe da fazenda. Um usuário é uma conta GLOBAL; o vínculo com a fazenda
 * (papel + permissões) é a Membership. A listagem e todas as operações são
 * escopadas pelo tenant atual via memberships — uma fazenda nunca enxerga os
 * colaboradores de outra.
 */
@ApiTags('Equipe / Usuarios')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('users')
export class UsersController {
  constructor(
    @InjectRepository(User) private usersRepo: Repository<User>,
    @InjectRepository(Membership) private membershipsRepo: Repository<Membership>,
    private ctx: TenantContextService,
  ) {}

  private emailValido(email: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // Visão de "membro da equipe": conta do usuário + papel/permissões no tenant atual.
  private toMembro(user: User, m: Membership) {
    return {
      id: user.id,
      nome: user.nome,
      email: user.email,
      telefone: user.telefone,
      perfil: m.role,
      permissoes: m.permissoes || null,
      perfilAcessoId: user.perfilAcessoId || null,
      status: m.status,
      isOwner: m.isOwner,
      ultimoAcesso: user.ultimoAcesso,
      dataExpiracao: user.dataExpiracao,
      createdAt: m.createdAt,
    };
  }

  @Get()
  async findAll() {
    const tid = this.ctx.requireTenantId();
    const memberships = await this.membershipsRepo.find({ where: { tenantId: tid } });
    if (memberships.length === 0) return [];
    const users = await this.usersRepo.find({ where: { id: In(memberships.map((m) => m.userId)) } });
    const byId = new Map(users.map((u) => [u.id, u]));
    return memberships
      .filter((m) => byId.has(m.userId))
      .map((m) => this.toMembro(byId.get(m.userId)!, m));
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const tid = this.ctx.requireTenantId();
    const m = await this.membershipsRepo.findOne({ where: { userId: id, tenantId: tid } });
    if (!m) throw new NotFoundException('Colaborador não encontrado nesta fazenda');
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Colaborador não encontrado');
    return this.toMembro(user, m);
  }

  @Post()
  @Roles('admin', 'gestor')
  async create(@Body() body: any) {
    const tid = this.ctx.requireTenantId();
    if (!body.nome?.trim()) throw new BadRequestException('Nome é obrigatório');
    if (!body.email?.trim()) throw new BadRequestException('Email é obrigatório');
    if (!this.emailValido(body.email.trim())) throw new BadRequestException('Email inválido');
    if (body.senha != null && String(body.senha).length < 6) {
      throw new BadRequestException('A senha deve ter no mínimo 6 caracteres');
    }

    const email = body.email.toLowerCase().trim();
    // Reaproveita a conta global se já existir; senão cria uma nova.
    let user = await this.usersRepo.findOne({ where: { email } });
    if (user) {
      const ja = await this.membershipsRepo.findOne({ where: { userId: user.id, tenantId: tid } });
      if (ja) throw new ConflictException('Este email já faz parte da equipe');
    } else {
      const senha = body.senha || 'Agroflow@2026';
      const hash = await bcrypt.hash(senha, 10);
      user = await this.usersRepo.save(
        this.usersRepo.create({
          nome: body.nome.trim(),
          email,
          senhaHash: hash,
          telefone: body.telefone || null,
          perfil: body.perfil || 'operador', // legado/display
          status: 'ativo',
          perfilAcessoId: body.perfilAcessoId || null,
        }),
      );
    }

    const membership = await this.membershipsRepo.save(
      this.membershipsRepo.create({
        userId: user.id,
        tenantId: tid,
        role: body.perfil || 'operador',
        permissoes: body.permissoes || null,
        isOwner: false,
        status: body.status || 'ativo',
      }),
    );
    return this.toMembro(user, membership);
  }

  @Put(':id')
  @Roles('admin', 'gestor')
  async update(@Param('id') id: string, @Body() data: any) {
    const tid = this.ctx.requireTenantId();
    const m = await this.membershipsRepo.findOne({ where: { userId: id, tenantId: tid } });
    if (!m) throw new NotFoundException('Colaborador não encontrado nesta fazenda');
    const user = await this.usersRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Colaborador não encontrado');

    // Conta global do usuário
    if (data.nome !== undefined) {
      if (!String(data.nome).trim()) throw new BadRequestException('Nome é obrigatório');
      user.nome = data.nome.trim();
    }
    if (data.email) {
      if (!this.emailValido(String(data.email).trim())) throw new BadRequestException('Email inválido');
      const email = data.email.toLowerCase().trim();
      const outro = await this.usersRepo.findOne({ where: { email } });
      if (outro && outro.id !== id) throw new ConflictException('Email já cadastrado');
      user.email = email;
    }
    if (data.telefone !== undefined) user.telefone = data.telefone;
    if (data.perfilAcessoId !== undefined) user.perfilAcessoId = data.perfilAcessoId || null;
    if (data.dataExpiracao) user.dataExpiracao = data.dataExpiracao;
    if (data.novaSenha) {
      if (String(data.novaSenha).length < 6) throw new BadRequestException('A senha deve ter no mínimo 6 caracteres');
      user.senhaHash = await bcrypt.hash(data.novaSenha, 10);
    }
    await this.usersRepo.save(user);

    // Papel/permissões/estado NO TENANT (membership)
    if (data.perfil !== undefined) m.role = data.perfil;
    if (data.permissoes !== undefined) m.permissoes = data.permissoes;
    if (data.status !== undefined) m.status = data.status;
    await this.membershipsRepo.save(m);

    return this.toMembro(user, m);
  }

  @Delete(':id')
  @Roles('admin', 'gestor')
  async remove(@Param('id') id: string) {
    const tid = this.ctx.requireTenantId();
    if (id === this.ctx.userId) {
      throw new ForbiddenException('Você não pode remover a si mesmo da equipe.');
    }
    const m = await this.membershipsRepo.findOne({ where: { userId: id, tenantId: tid } });
    if (!m) throw new NotFoundException('Colaborador não encontrado nesta fazenda');
    if (m.isOwner) {
      throw new ForbiddenException('O proprietário da fazenda não pode ser removido.');
    }
    // Remove o vínculo com a fazenda (não apaga a conta global do usuário)
    await this.membershipsRepo.delete({ userId: id, tenantId: tid });
    return { removed: true };
  }
}
