import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Request, BadRequestException, ConflictException } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { UsersService } from './users.service';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import * as bcrypt from 'bcryptjs';

@ApiTags('Usuarios')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('users')
export class UsersController {
  constructor(
    private service: UsersService,
    @InjectRepository(User)
    private usersRepo: Repository<User>,
  ) {}

  private isAdmin(user: User): boolean {
    return user?.perfil === 'admin';
  }

 @Get()
async findAll(@Request() req: any) {
  const userId = req.user.sub || req.user.userId;
  const user = await this.usersRepo.findOne({ where: { id: userId } });
  if (user?.perfil === 'admin' && !user?.tenantId) {
    return this.service.findAll();
  }
  if (user?.tenantId) {
    return this.usersRepo.find({ where: { tenantId: user.tenantId } });
  }
  return [];
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles('admin')
  async create(@Body() body: any, @Request() req: any) {
    const userId = req.user.sub || req.user.userId;
    const user = await this.usersRepo.findOne({ where: { id: userId } });

    if (!body.nome || !body.nome.trim()) throw new BadRequestException('Nome é obrigatório');
    if (!body.email || !body.email.trim()) throw new BadRequestException('Email é obrigatório');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.email.trim())) throw new BadRequestException('Email inválido');
    if (body.senha != null && String(body.senha).length < 6) {
      throw new BadRequestException('A senha deve ter no mínimo 6 caracteres');
    }

    const email = body.email.toLowerCase().trim();
    const jaExiste = await this.usersRepo.findOne({ where: { email } });
    if (jaExiste) throw new ConflictException('Email já cadastrado');

    const senha = body.senha || 'Agroflow@2026';
    const hash = await bcrypt.hash(senha, 10);
    const obj: any = {
      nome: body.nome.trim(),
      email,
      senhaHash: hash,
      perfil: body.perfil || 'operador',
      status: body.status || 'ativo',
      telefone: body.telefone,
      permissoes: body.permissoes,
      perfilAcessoId: body.perfilAcessoId,
    };
    if (user && !this.isAdmin(user)) {
      obj.tenantId = user.tenantId;
    }
    return this.service.create(obj);
  }

  @Put(':id')
  @Roles('admin')
  async update(@Param('id') id: string, @Body() data: any) {
    if (data.nome !== undefined && !String(data.nome).trim()) {
      throw new BadRequestException('Nome é obrigatório');
    }
    if (data.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(String(data.email).trim())) throw new BadRequestException('Email inválido');
      const email = data.email.toLowerCase().trim();
      const outro = await this.usersRepo.findOne({ where: { email } });
      if (outro && outro.id !== id) throw new ConflictException('Email já cadastrado');
      data.email = email;
    }
    if (data.novaSenha && String(data.novaSenha).length < 6) {
      throw new BadRequestException('A senha deve ter no mínimo 6 caracteres');
    }
    if (data.senha) {
      data.senhaHash = await bcrypt.hash(data.senha, 10);
      delete data.senha;
    }
    if (data.novaSenha) {
      data.senhaHash = await bcrypt.hash(data.novaSenha, 10);
      delete data.novaSenha;
    }
    if (!data.dataExpiracao) {
      delete data.dataExpiracao;
    }
    return this.service.update(id, data);
  }

  @Delete(':id')
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
