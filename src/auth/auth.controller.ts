import { Controller, Post, Body, HttpCode, Req } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { Public } from './public.decorator';

export class LoginDto {
  email: string;
  senha: string;
}

@ApiTags('Autenticação')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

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
}
