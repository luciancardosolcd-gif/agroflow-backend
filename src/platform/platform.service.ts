import { Injectable, BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Tenant } from '../tenants/tenant.entity';
import { Membership } from '../tenants/membership.entity';
import { User } from '../users/user.entity';
import { AccessLog } from '../logs/access-log.entity';
import { PerfisService } from '../perfis/perfis.service';
import { CategoriasService } from '../categorias/categorias.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class PlatformService {
  constructor(
    @InjectRepository(Tenant) private tenantsRepo: Repository<Tenant>,
    @InjectRepository(Membership) private membershipsRepo: Repository<Membership>,
    @InjectRepository(User) private usersRepo: Repository<User>,
    @InjectRepository(AccessLog) private logsRepo: Repository<AccessLog>,
    private readonly perfisService: PerfisService,
    private readonly categoriasService: CategoriasService,
  ) {}

  private emailValido(email: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  private async auditar(superAdmin: { userId?: string; email?: string }, tenantId: string, acao: string, detalhes: string) {
    await this.logsRepo
      .save(this.logsRepo.create({
        userId: superAdmin.userId,
        userEmail: superAdmin.email,
        userName: 'Super Admin',
        tenantId,
        acao,
        modulo: 'Platform',
        detalhes,
      }))
      .catch(() => {});
  }

  async listarTenants() {
    const tenants = await this.tenantsRepo.find({ order: { createdAt: 'DESC' } });
    const memberships = await this.membershipsRepo.find();
    const porTenant = new Map<string, number>();
    for (const m of memberships) porTenant.set(m.tenantId, (porTenant.get(m.tenantId) || 0) + 1);
    return tenants.map((t) => ({ ...t, totalMembros: porTenant.get(t.id) || 0 }));
  }

  async getTenant(id: string) {
    const tenant = await this.tenantsRepo.findOne({ where: { id } });
    if (!tenant) throw new NotFoundException('Fazenda não encontrada');
    const memberships = await this.membershipsRepo.find({ where: { tenantId: id } });
    const users = memberships.length
      ? await this.usersRepo.find({ where: { id: In(memberships.map((m) => m.userId)) } })
      : [];
    const byId = new Map(users.map((u) => [u.id, u]));
    const membros = memberships
      .filter((m) => byId.has(m.userId))
      .map((m) => {
        const u = byId.get(m.userId)!;
        return { id: u.id, nome: u.nome, email: u.email, role: m.role, isOwner: m.isOwner, status: m.status };
      });
    return { ...tenant, membros };
  }

  async criarTenant(data: any, superAdmin: { userId?: string; email?: string }) {
    if (!data.nome?.trim()) throw new BadRequestException('Nome da fazenda é obrigatório');
    if (!data.adminNome?.trim()) throw new BadRequestException('Nome do administrador é obrigatório');
    if (!data.adminEmail?.trim() || !this.emailValido(data.adminEmail.trim())) {
      throw new BadRequestException('Email do administrador inválido');
    }
    if (!data.adminSenha || String(data.adminSenha).length < 6) {
      throw new BadRequestException('A senha do administrador deve ter no mínimo 6 caracteres');
    }

    const email = data.adminEmail.toLowerCase().trim();
    if (await this.usersRepo.findOne({ where: { email } })) {
      throw new ConflictException('Já existe um usuário com esse email');
    }

    // 1) Tenant
    const tenant = await this.tenantsRepo.save(
      this.tenantsRepo.create({
        nome: data.nome.trim(),
        documento: data.documento || null,
        cidade: data.cidade || null,
        estado: data.estado || null,
        plano: data.plano || 'trial',
        status: 'ativo',
      }),
    );

    // 2) Usuário admin + membership de owner
    const hash = await bcrypt.hash(data.adminSenha, 10);
    const admin = await this.usersRepo.save(
      this.usersRepo.create({
        nome: data.adminNome.trim(),
        email,
        senhaHash: hash,
        perfil: 'admin',
        status: 'ativo',
      }),
    );
    await this.membershipsRepo.save(
      this.membershipsRepo.create({
        userId: admin.id,
        tenantId: tenant.id,
        role: 'admin',
        isOwner: true,
        status: 'ativo',
      }),
    );

    // 3) Semeia perfis de acesso e plano de contas padrão PARA ESTA fazenda
    await this.perfisService.seedParaTenant(tenant.id);
    await this.categoriasService.seedParaTenant(tenant.id);

    // 4) Auditoria
    await this.auditar(superAdmin, tenant.id, 'TENANT_CRIADO', `Fazenda "${tenant.nome}" criada; admin ${email}`);

    return { tenant, admin: { id: admin.id, nome: admin.nome, email: admin.email } };
  }

  async atualizarTenant(id: string, data: any, superAdmin: { userId?: string; email?: string }) {
    const tenant = await this.tenantsRepo.findOne({ where: { id } });
    if (!tenant) throw new NotFoundException('Fazenda não encontrada');

    if (data.status && !['ativo', 'suspenso', 'cancelado'].includes(data.status)) {
      throw new BadRequestException('Status inválido');
    }
    const antes = tenant.status;
    if (data.nome !== undefined) tenant.nome = data.nome;
    if (data.plano !== undefined) tenant.plano = data.plano;
    if (data.documento !== undefined) tenant.documento = data.documento;
    if (data.status !== undefined) tenant.status = data.status;
    const salvo = await this.tenantsRepo.save(tenant);

    if (data.status && data.status !== antes) {
      await this.auditar(superAdmin, id, 'TENANT_STATUS', `Status "${antes}" -> "${data.status}"`);
    }
    return salvo;
  }
}
