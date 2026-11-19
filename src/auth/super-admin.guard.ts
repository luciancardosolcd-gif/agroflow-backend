import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';

/**
 * Permite apenas o super admin da plataforma (isSuperAdmin = true).
 * Usado nas rotas administrativas globais (/platform/*).
 */
@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    if (!req.user?.isSuperAdmin) {
      throw new ForbiddenException('Acesso restrito ao super admin da plataforma.');
    }
    return true;
  }
}
