import { Controller, Post, Body, HttpCode, Req } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { Public } from './public.decorator';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import * as bcrypt from 'bcryptjs';

export class LoginDto {
  email: string;
  senha: string;
}

@ApiTags('Autenticação')
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    @InjectRepository(User)
    private usersRepo: Repository<User>,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Login' })
  async login(@Body() dto: LoginDto, @Req() req: any) {
    const ip = req.headers['x-forwarded-for'] || req.connection?.remoteAddress || 'unknown';
    return this.authService.login(dto.email, dto.senha, ip);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  async refresh(@Body('refreshToken') token: string) {
    return this.authService.refresh(token);
  }

  @Public()
  @Post('register')
  @HttpCode(201)
  async register(@Body() dto: any) {
    const hash = await bcrypt.hash(dto.senha, 10);
    const user = this.usersRepo.create({
      nome: dto.nome,
      email: dto.email.toLowerCase(),
      senhaHash: hash,
      perfil: dto.perfil || 'operador',
      status: 'ativo',
    });
    return this.usersRepo.save(user);
  }

  @Public()
  @Post('cadastro-visitante')
  @HttpCode(201)
  async cadastroVisitante(@Body() dto: any) {
    const jaExiste = await this.usersRepo.findOne({ where: { email: dto.email.toLowerCase() } });
    if (jaExiste) throw new Error('E-mail já cadastrado');
    const hash = await bcrypt.hash(dto.senha, 10);
    const expiracao = new Date();
    expiracao.setDate(expiracao.getDate() + 30);
    const user = this.usersRepo.create({
      nome: dto.nome,
      email: dto.email.toLowerCase(),
      senhaHash: hash,
      perfil: 'visitante',
      status: 'ativo',
      dataExpiracao: expiracao,
    });
    return this.usersRepo.save(user);
  }
}
