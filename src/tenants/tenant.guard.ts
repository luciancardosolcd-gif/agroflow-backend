import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Membership } from './membership.entity';
import { Tenant } from './tenant.entity';
import { IS_PUBLIC_KEY } from '../auth/public.decorator';

/**
 * Resolve e valida o contexto de fazenda (tenant) de cada requisição, a partir
 * das memberships do usuário autenticado. Fail-closed: usuário sem membership
 * ativa é negado. Escreve o contexto em req.tenantContext (lido pelo
 * TenantContextService). Roda como APP_GUARD, depois do JwtAuthGuard.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @InjectRepository(Membership) private memberships: Repository<Membership>,
    @InjectRepository(Tenant) private tenants: Repository<Tenant>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest();
    const user = req.user;
    if (!user) throw new ForbiddenException('Não autenticado');
    const userId = user.userId || user.sub;

    // Super admin de plataforma: acesso global explícito (sem tenant obrigatório).
    // Pode opcionalmente operar sobre uma fazenda via header X-Tenant-Id.
    if (user.isSuperAdmin) {
      const header = req.headers['x-tenant-id'];
      req.tenantContext = {
        tenantId: typeof header === 'string' ? header : null,
        userId,
        isSuperAdmin: true,
        role: 'superadmin',
        permissoes: null,
      };
      return true;
    }

    // Usuário comum: a fazenda vem das memberships ativas (fail-closed).
    const ativas = await this.memberships.find({ where: { userId, status: 'ativo' } });
    if (ativas.length === 0) {
      throw new ForbiddenException('Usuário sem fazenda associada.');
    }

    let ativa: Membership;
    if (ativas.length === 1) {
      ativa = ativas[0];
    } else {
      // Multi-fazenda: exige indicação explícita, validada contra as memberships.
      const requested = req.headers['x-tenant-id'];
      ativa = ativas.find((m) => m.tenantId === requested);
      if (!ativa) throw new ForbiddenException('Fazenda ativa não informada ou inválida.');
    }

    // A fazenda precisa estar ativa (suspensa/cancelada bloqueia o acesso).
    const tenant = await this.tenants.findOne({ where: { id: ativa.tenantId } });
    if (!tenant || tenant.status !== 'ativo') {
      throw new ForbiddenException('Esta fazenda está suspensa ou inativa. Fale com o suporte.');
    }

    req.tenantContext = {
      tenantId: ativa.tenantId,
      userId,
      isSuperAdmin: false,
      role: ativa.role,
      permissoes: ativa.permissoes || null,
    };
    return true;
  }
}
