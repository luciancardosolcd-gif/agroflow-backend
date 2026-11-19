import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import * as bcrypt from 'bcryptjs';

/**
 * Garante que exista pelo menos um super admin da plataforma.
 * Credenciais vêm de env (SUPER_ADMIN_EMAIL / SUPER_ADMIN_SENHA); se não houver
 * nenhum super admin, cria/promove um na inicialização. Singleton (não
 * request-scoped) para poder rodar no onModuleInit.
 */
@Injectable()
export class SuperAdminBootstrap implements OnModuleInit {
  private readonly logger = new Logger('SuperAdminBootstrap');

  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
  ) {}

  async onModuleInit() {
    const existentes = await this.usersRepo.count({ where: { isSuperAdmin: true } });
    if (existentes > 0) return;

    const email = (process.env.SUPER_ADMIN_EMAIL || 'super@agroflow.com').toLowerCase();
    const senha = process.env.SUPER_ADMIN_SENHA || 'Super@2026';

    const existente = await this.usersRepo.findOne({ where: { email } });
    if (existente) {
      existente.isSuperAdmin = true;
      await this.usersRepo.save(existente);
      this.logger.log(`Super admin promovido: ${email}`);
      return;
    }

    const hash = await bcrypt.hash(senha, 10);
    await this.usersRepo.save(
      this.usersRepo.create({
        nome: 'Super Admin',
        email,
        senhaHash: hash,
        isSuperAdmin: true,
        perfil: 'admin',
        status: 'ativo',
      }),
    );
    this.logger.log(`Super admin criado: ${email}`);
  }
}
