import { Injectable, Scope, Inject, ForbiddenException } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';

export interface TenantContextData {
  tenantId: string | null;
  userId: string | null;
  isSuperAdmin: boolean;
  role?: string | null;
  permissoes?: Record<string, any> | null;
}

/**
 * Contexto de tenant resolvido por requisição. É populado pelo TenantGuard
 * (em req.tenantContext) a partir da identidade autenticada + memberships —
 * NUNCA de um tenantId enviado pelo cliente.
 *
 * `requireTenantId()` é fail-closed: sem contexto válido, a operação é negada.
 */
@Injectable({ scope: Scope.REQUEST })
export class TenantContextService {
  constructor(@Inject(REQUEST) private readonly req: any) {}

  private get data(): TenantContextData {
    return this.req.tenantContext || { tenantId: null, userId: null, isSuperAdmin: false };
  }

  get tenantId(): string | null { return this.data.tenantId; }
  get userId(): string | null { return this.data.userId; }
  get isSuperAdmin(): boolean { return this.data.isSuperAdmin; }
  get role(): string | null { return this.data.role ?? null; }
  get permissoes(): Record<string, any> | null { return this.data.permissoes ?? null; }

  requireTenantId(): string {
    const t = this.data.tenantId;
    if (!t) throw new ForbiddenException('Operação sem contexto de fazenda (tenant).');
    return t;
  }
}
