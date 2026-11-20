import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Patrimonio } from './patrimonio.entity';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class PatrimonioService {
  constructor(
    @InjectRepository(Patrimonio) private repo: Repository<Patrimonio>,
    private readonly ctx: TenantContextService,
  ) {}

  private tid() {
    return this.ctx.requireTenantId();
  }

  findAll(incluirArquivados = false) {
    const where: any = { tenantId: this.tid() };
    if (!incluirArquivados) where.arquivado = false;
    return this.repo.find({ where, order: { nome: 'ASC' } });
  }

  async findOne(id: string) {
    const p = await this.repo.findOne({ where: { id, tenantId: this.tid() } });
    if (!p) throw new NotFoundException('Patrimônio não encontrado');
    return p;
  }

  create(data: Partial<Patrimonio>) {
    this.validar(data);
    return this.repo.save(this.repo.create({ ...data, tenantId: this.tid(), arquivado: false }));
  }

  async update(id: string, data: Partial<Patrimonio>) {
    this.validar(data);
    const p = await this.findOne(id);
    const { tenantId, tipo, ...rest } = data as any; // tipo é imutável após criado
    return this.repo.save(this.repo.merge(p, rest));
  }

  async arquivar(id: string) {
    const p = await this.findOne(id);
    p.arquivado = !p.arquivado;
    return this.repo.save(p);
  }

  async remove(id: string) {
    const p = await this.findOne(id);
    return this.repo.remove(p);
  }

  /** Atualiza a leitura do medidor (horímetro/odômetro) se a nova for maior */
  async atualizarMedidor(id: string, leitura: number, tipoMedidor: 'horimetro' | 'odometro') {
    const p = await this.findOne(id);
    const atual = Number(p[tipoMedidor]) || 0;
    if (leitura > atual) {
      p[tipoMedidor] = leitura;
      await this.repo.save(p);
    }
    return p;
  }

  private validar(data: Partial<Patrimonio>) {
    if (!data.nome?.trim()) throw new BadRequestException('Nome é obrigatório');
    if (data.valorAquisicao != null && Number(data.valorAquisicao) < 0)
      throw new BadRequestException('Valor de aquisição não pode ser negativo');
    if (data.vidaUtil != null && Number(data.vidaUtil) < 0)
      throw new BadRequestException('Vida útil não pode ser negativa');
    if (data.horimetro != null && Number(data.horimetro) < 0)
      throw new BadRequestException('Horímetro não pode ser negativo');
    if (data.odometro != null && Number(data.odometro) < 0)
      throw new BadRequestException('Odômetro não pode ser negativo');
  }
}
