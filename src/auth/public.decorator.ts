import { SetMetadata } from '@nestjs/common';

// Marca uma rota como pública (sem autenticação nem contexto de tenant).
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
