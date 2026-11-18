import { Injectable, NotFoundException } from '@nestjs/common';
import { Repository, Between, ILike } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { CotacaoInsumo, Segmento, Moeda } from './cotacao-insumo.entity';
import { CreateCotacaoInsumoDto } from './dto/create-cotacao-insumo.dto';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class CotacoesInsumosService {
  constructor(
    @InjectRepository(CotacaoInsumo)
    private readonly repo: Repository<CotacaoInsumo>,
    private readonly ctx: TenantContextService,
  ) {}

  private tid() {
    return this.ctx.requireTenantId();
  }

  async create(dto: CreateCotacaoInsumoDto): Promise<CotacaoInsumo> {
    const cotacao = this.repo.create({
      ...dto,
      usuario_id: this.ctx.userId || undefined,
      tenantId: this.tid(),
    } as any);
    return this.repo.save(cotacao) as any;
  }

  async findAll(filters?: {
    empresa?: string; segmento?: Segmento; produto?: string;
    principio_ativo?: string; moeda?: Moeda; data_inicio?: string; data_fim?: string;
  }): Promise<CotacaoInsumo[]> {
    const base: any = { tenantId: this.tid() };
    if (filters?.empresa) base.empresa = ILike(`%${filters.empresa}%`);
    if (filters?.segmento) base.segmento = filters.segmento;
    if (filters?.produto) base.produto_comercial = ILike(`%${filters.produto}%`);
    if (filters?.principio_ativo) base.principio_ativo = ILike(`%${filters.principio_ativo}%`);
    if (filters?.moeda) base.moeda = filters.moeda;
    if (filters?.data_inicio && filters?.data_fim) {
      base.data_cotacao = Between(filters.data_inicio, filters.data_fim);
    }
    return this.repo.find({ where: base, order: { created_at: 'DESC' } });
  }

  async findOne(id: string): Promise<CotacaoInsumo> {
    const cotacao = await this.repo.findOne({ where: { id, tenantId: this.tid() } });
    if (!cotacao) throw new NotFoundException('Cotação não encontrada');
    return cotacao;
  }

  async update(id: string, dto: Partial<CreateCotacaoInsumoDto>): Promise<CotacaoInsumo> {
    const cotacao = await this.findOne(id);
    const { tenantId, ...rest } = dto as any;
    Object.assign(cotacao, rest);
    return this.repo.save(cotacao);
  }

  async remove(id: string): Promise<void> {
    const cotacao = await this.findOne(id);
    await this.repo.remove(cotacao);
  }

  private findScoped(extra: any = {}) {
    return this.repo.find({ where: { tenantId: this.tid(), ...extra }, order: { created_at: 'DESC' } });
  }

  async getDashboard() {
    const todas = await this.findScoped();
    const totalEmpresas = new Set(todas.map((c) => c.empresa)).size;
    const totalProdutos = new Set(todas.map((c) => c.produto_comercial)).size;
    const totalPrincipios = new Set(todas.filter((c) => c.principio_ativo).map((c) => c.principio_ativo)).size;
    const precosBRL = todas.filter((c) => c.moeda === Moeda.REAL && c.preco_unitario > 0).map((c) => Number(c.preco_unitario));
    const menorCotacao = precosBRL.length ? Math.min(...precosBRL) : 0;
    const maiorCotacao = precosBRL.length ? Math.max(...precosBRL) : 0;
    return {
      menorCotacao, maiorCotacao, economiaPotencial: maiorCotacao - menorCotacao,
      totalEmpresas, totalProdutos, totalPrincipiosAtivos: totalPrincipios,
      ultimaAtualizacao: todas[0]?.created_at ?? null, totalCotacoes: todas.length,
    };
  }

  async comparar(principioAtivo: string) {
    const cotacoes = await this.repo.find({
      where: { tenantId: this.tid(), principio_ativo: ILike(`%${principioAtivo}%`) },
      order: { preco_unitario: 'ASC' },
    });
    if (!cotacoes.length) return { principioAtivo, cotacoes: [], resumo: null };
    const precos = cotacoes.map((c) => Number(c.preco_unitario));
    const menor = Math.min(...precos);
    const maior = Math.max(...precos);
    const media = precos.reduce((a, b) => a + b, 0) / precos.length;
    return {
      principioAtivo, cotacoes,
      resumo: {
        menorPreco: menor, maiorPreco: maior, precoMedio: media,
        diferencaPercentual: maior > 0 ? ((maior - menor) / maior) * 100 : 0,
        totalEmpresas: new Set(cotacoes.map((c) => c.empresa)).size,
      },
    };
  }

  async getPrecoPorSegmento() {
    const cotacoes = await this.findScoped();
    const por: Record<string, number[]> = {};
    for (const c of cotacoes) {
      (por[c.segmento] ||= []).push(Number(c.preco_unitario));
    }
    return Object.entries(por).map(([segmento, precos]) => ({
      segmento, mediaPreco: precos.reduce((a, b) => a + b, 0) / precos.length, total: precos.length,
    }));
  }

  async getRankingEmpresas() {
    const cotacoes = await this.findScoped();
    const map: Record<string, { precos: number[]; total: number }> = {};
    for (const c of cotacoes) {
      (map[c.empresa] ||= { precos: [], total: 0 });
      map[c.empresa].precos.push(Number(c.preco_unitario));
      map[c.empresa].total++;
    }
    return Object.entries(map)
      .map(([empresa, d]) => ({ empresa, mediaPreco: d.precos.reduce((a, b) => a + b, 0) / d.precos.length, totalCotacoes: d.total }))
      .sort((a, b) => a.mediaPreco - b.mediaPreco)
      .slice(0, 5);
  }

  async getEvolucaoPrecos(dias = 30) {
    const dataInicio = new Date();
    dataInicio.setDate(dataInicio.getDate() - dias);
    const cotacoes = await this.repo.find({
      where: { tenantId: this.tid(), created_at: Between(dataInicio, new Date()) as any },
      order: { created_at: 'ASC' },
    });
    const porDia: Record<string, number[]> = {};
    for (const c of cotacoes) {
      const dia = new Date(c.created_at).toISOString().split('T')[0];
      (porDia[dia] ||= []).push(Number(c.preco_unitario));
    }
    return Object.entries(porDia).map(([data, precos]) => ({
      data, mediaPreco: precos.reduce((a, b) => a + b, 0) / precos.length,
    }));
  }

  calcularPrecoUnitario(cotacao: CotacaoInsumo) {
    const preco = Number(cotacao.preco_unitario);
    const volume = Number(cotacao.volume_embalagem) || 1;
    const concentracao = Number(cotacao.concentracao) || 0;
    return {
      precoPorLitroKg: preco / volume,
      precoPorGramaIA: concentracao > 0 ? preco / (volume * concentracao) : null,
      precoTotal: preco,
    };
  }
}
