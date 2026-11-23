import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TanqueDiesel } from './tanque-diesel.entity';
import { CompraDiesel } from './compra-diesel.entity';
import { Abastecimento } from './abastecimento.entity';
import { Combustivel } from './combustivel.entity';
import { TenantContextService } from '../tenants/tenant-context.service';

const COMBUSTIVEIS_PADRAO = ['Diesel S-500', 'Diesel S-10', 'Gasolina', 'Etanol', 'Arla 32'];

@Injectable()
export class DieselService {
  constructor(
    @InjectRepository(TanqueDiesel)
    private tanquesRepo: Repository<TanqueDiesel>,
    @InjectRepository(CompraDiesel)
    private comprasRepo: Repository<CompraDiesel>,
    @InjectRepository(Abastecimento)
    private abastRepo: Repository<Abastecimento>,
    @InjectRepository(Combustivel)
    private combustiveisRepo: Repository<Combustivel>,
    private readonly ctx: TenantContextService,
  ) {}

  private tid() {
    return this.ctx.requireTenantId();
  }

  // ───────── Combustíveis (catálogo) ─────────
  async findAllCombustiveis() {
    const tid = this.tid();
    let lista = await this.combustiveisRepo.find({ where: { tenantId: tid }, order: { nome: 'ASC' } });
    // Semeia os combustíveis padrão na primeira vez (por fazenda)
    if (lista.length === 0) {
      await this.combustiveisRepo.save(
        COMBUSTIVEIS_PADRAO.map((nome) => this.combustiveisRepo.create({ nome, tenantId: tid })),
      );
      lista = await this.combustiveisRepo.find({ where: { tenantId: tid }, order: { nome: 'ASC' } });
    }
    return lista;
  }

  createCombustivel(data: any) {
    if (!data.nome?.trim()) throw new BadRequestException('Informe o nome do combustível');
    return this.combustiveisRepo.save(this.combustiveisRepo.create({ nome: data.nome.trim(), tenantId: this.tid() }));
  }

  async removeCombustivel(id: string) {
    const c = await this.combustiveisRepo.findOne({ where: { id, tenantId: this.tid() } });
    if (!c) throw new NotFoundException('Combustível não encontrado');
    const emUso = await this.tanquesRepo.count({ where: { tenantId: this.tid(), combustivelId: id } });
    if (emUso > 0) throw new ConflictException('Há tanques usando este combustível. Remova o vínculo antes de excluir.');
    return this.combustiveisRepo.delete({ id, tenantId: this.tid() });
  }

  // Custo médio ponderado (R$/L) de cada tanque, a partir das entradas precificadas
  private async custoMedioPorTanque(): Promise<Record<string, number>> {
    const raw = await this.comprasRepo
      .createQueryBuilder('c')
      .select('c.tanqueId', 'tanqueId')
      .addSelect('SUM(CAST(c."valorTotal" AS DECIMAL))', 'valor')
      .addSelect('SUM(CAST(c.litros AS DECIMAL))', 'litros')
      .where('c.tenantId = :tid', { tid: this.tid() })
      .andWhere('c."valorTotal" IS NOT NULL')
      .groupBy('c.tanqueId')
      .getRawMany();
    const map: Record<string, number> = {};
    for (const r of raw) {
      const litros = Number(r.litros);
      if (litros > 0) map[r.tanqueId] = Number(r.valor) / litros;
    }
    return map;
  }

  async custoMedioDoTanque(tanqueId: string): Promise<number | null> {
    const map = await this.custoMedioPorTanque();
    return map[tanqueId] ?? null;
  }

  // ───────── Tanques ─────────
  async findAllTanques() {
    const [tanques, custos] = await Promise.all([
      this.tanquesRepo.find({ where: { tenantId: this.tid() }, order: { nome: 'ASC' } }),
      this.custoMedioPorTanque(),
    ]);
    // Anexa o custo médio (R$/L) derivado das entradas
    return tanques.map((t) => ({ ...t, custoMedio: custos[t.id] ?? null }));
  }

  async findOneTanque(id: string) {
    const t = await this.tanquesRepo.findOne({ where: { id, tenantId: this.tid() } });
    if (!t) throw new NotFoundException('Tanque não encontrado');
    return t;
  }

  private validarTanque(opts: { capacidade?: any; saldoAtual?: any; estoqueMinimo?: any }) {
    const num = (v: any) => (v == null || v === '' ? null : Number(v));
    const cap = num(opts.capacidade);
    const saldo = num(opts.saldoAtual);
    const min = num(opts.estoqueMinimo);
    if (cap != null && cap < 0) throw new BadRequestException('Capacidade não pode ser negativa');
    if (saldo != null && saldo < 0) throw new BadRequestException('Saldo não pode ser negativo');
    if (min != null && min < 0) throw new BadRequestException('Nível mínimo não pode ser negativo');
    if (cap != null && saldo != null && saldo > cap)
      throw new BadRequestException(`O saldo (${saldo} L) não pode ser maior que a capacidade (${cap} L)`);
  }

  createTanque(data: any) {
    this.validarTanque(data);
    return this.tanquesRepo.save(this.tanquesRepo.create({ ...data, tenantId: this.tid() }));
  }

  async updateTanque(id: string, data: any) {
    const t = await this.findOneTanque(id);
    const { saldoAtual, tenantId, ...rest } = data;
    this.validarTanque({
      capacidade: rest.capacidade,
      estoqueMinimo: rest.estoqueMinimo,
      saldoAtual: rest.capacidade != null && rest.capacidade !== '' ? Number(t.saldoAtual) : undefined,
    });
    return this.tanquesRepo.save(this.tanquesRepo.merge(t, rest));
  }

  async removeTanque(id: string) {
    await this.findOneTanque(id); // garante que é do tenant
    const [abast, compras] = await Promise.all([
      this.abastRepo.count({ where: { tanqueId: id, tenantId: this.tid() } }),
      this.comprasRepo.count({ where: { tanqueId: id, tenantId: this.tid() } }),
    ]);
    if (abast > 0 || compras > 0)
      throw new ConflictException(
        'Este tanque tem abastecimentos ou entradas vinculados e não pode ser excluído. Inative-o (status) em vez de excluir.',
      );
    return this.tanquesRepo.delete({ id, tenantId: this.tid() });
  }

  // ───────── Entradas (compras) ─────────
  findAllCompras() {
    return this.comprasRepo.find({ where: { tenantId: this.tid() }, order: { data: 'DESC', createdAt: 'DESC' } });
  }

  async createCompra(data: any) {
    const tanque = await this.findOneTanque(data.tanqueId); // escopado por tenant
    const litros = Number(data.litros);
    if (!litros || litros <= 0) throw new BadRequestException('Informe os litros da compra');

    const precoLitro = data.precoLitro != null && data.precoLitro !== '' ? Number(data.precoLitro) : null;
    const valorTotal =
      data.valorTotal != null && data.valorTotal !== ''
        ? Number(data.valorTotal)
        : precoLitro != null
        ? Number((litros * precoLitro).toFixed(2))
        : null;

    const novoSaldo = Number(tanque.saldoAtual) + litros;
    if (tanque.capacidade != null && novoSaldo > Number(tanque.capacidade)) {
      throw new BadRequestException(
        `A entrada ultrapassa a capacidade do tanque "${tanque.nome}" (capacidade: ${tanque.capacidade} L, saldo ficaria: ${novoSaldo} L)`,
      );
    }
    tanque.saldoAtual = novoSaldo;
    await this.tanquesRepo.save(tanque);

    return this.comprasRepo.save(
      this.comprasRepo.create({
        tanqueId: tanque.id,
        tanqueNome: tanque.nome,
        data: data.data || new Date().toISOString().split('T')[0],
        litros,
        precoLitro,
        valorTotal,
        fornecedor: data.fornecedorNome || data.fornecedor || null,
        fornecedorId: data.fornecedorId || null,
        notaFiscal: data.notaFiscal || null,
        observacao: data.observacao || null,
        tenantId: this.tid(),
      }),
    );
  }

  async removeCompra(id: string) {
    const compra = await this.comprasRepo.findOne({ where: { id, tenantId: this.tid() } });
    if (!compra) throw new NotFoundException('Entrada não encontrada');
    const tanque = await this.tanquesRepo.findOne({ where: { id: compra.tanqueId, tenantId: this.tid() } });
    if (tanque) {
      tanque.saldoAtual = Number(tanque.saldoAtual) - Number(compra.litros);
      await this.tanquesRepo.save(tanque);
    }
    return this.comprasRepo.delete({ id, tenantId: this.tid() });
  }

  // ───────── Abastecimentos (saídas) ─────────
  findAllAbastecimentos() {
    return this.abastRepo.find({ where: { tenantId: this.tid() }, order: { data: 'DESC', createdAt: 'DESC' } });
  }

  // consumo = litros / (leitura atual − leitura do abastecimento anterior da mesma máquina, no mesmo tenant)
  private async calcularConsumo(maquinarioId: string, medidorAtual: number | null, litros: number) {
    if (medidorAtual == null) return null;
    const anterior = await this.abastRepo
      .createQueryBuilder('a')
      .where('a.tenantId = :tid', { tid: this.tid() })
      .andWhere('a.maquinarioId = :maquinarioId', { maquinarioId })
      .andWhere('a.medidor IS NOT NULL')
      .andWhere('a.medidor < :medidorAtual', { medidorAtual })
      .orderBy('a.medidor', 'DESC')
      .getOne();
    if (!anterior || anterior.medidor == null) return null;
    const delta = medidorAtual - Number(anterior.medidor);
    if (delta <= 0) return null;
    return Number((litros / delta).toFixed(2));
  }

  async createAbastecimento(data: any) {
    const litros = Number(data.litros);
    if (!litros || litros <= 0) throw new BadRequestException('Informe os litros do abastecimento');
    if (!data.maquinarioId) throw new BadRequestException('Selecione a máquina');

    const medidor = data.medidor != null && data.medidor !== '' ? Number(data.medidor) : null;
    if (medidor != null) {
      const ultimo = await this.abastRepo
        .createQueryBuilder('a')
        .where('a.tenantId = :tid', { tid: this.tid() })
        .andWhere('a.maquinarioId = :mid', { mid: data.maquinarioId })
        .andWhere('a.medidor IS NOT NULL')
        .orderBy('a.medidor', 'DESC')
        .getOne();
      if (ultimo && ultimo.medidor != null && medidor < Number(ultimo.medidor)) {
        throw new BadRequestException(
          `A leitura do medidor (${medidor}) é menor que a última registrada (${ultimo.medidor}) para esta máquina.`,
        );
      }
    }

    let tanque: TanqueDiesel | null = null;
    // Custo do abastecimento é DERIVADO do custo médio das entradas do tanque,
    // não é mais digitado manualmente (se entrou a R$6,10/L, cada litro que sai custa R$6,10).
    let precoLitro: number | null = null;
    if (data.tanqueId) {
      tanque = await this.findOneTanque(data.tanqueId); // escopado por tenant
      if (litros > Number(tanque.saldoAtual)) {
        throw new BadRequestException(
          `Saldo insuficiente no tanque "${tanque.nome}" (disponível: ${tanque.saldoAtual} L, solicitado: ${litros} L)`,
        );
      }
      precoLitro = await this.custoMedioDoTanque(tanque.id);
      tanque.saldoAtual = Number(tanque.saldoAtual) - litros;
      await this.tanquesRepo.save(tanque);
    }

    const valorTotal = precoLitro != null ? Number((litros * precoLitro).toFixed(2)) : null;

    const consumo = await this.calcularConsumo(data.maquinarioId, medidor, litros);

    return this.abastRepo.save(
      this.abastRepo.create({
        tanqueId: data.tanqueId || null,
        maquinarioId: data.maquinarioId,
        maquinarioNome: data.maquinarioNome || null,
        operadorId: data.operadorId || null,
        operadorNome: data.operadorNome || null,
        data: data.data || new Date().toISOString().split('T')[0],
        litros,
        precoLitro,
        valorTotal,
        tipoMedidor: data.tipoMedidor || 'horimetro',
        medidor,
        consumo,
        safraId: data.safraId || null,
        observacao: data.observacao || null,
        tenantId: this.tid(),
      }),
    );
  }

  async removeAbastecimento(id: string) {
    const ab = await this.abastRepo.findOne({ where: { id, tenantId: this.tid() } });
    if (!ab) throw new NotFoundException('Abastecimento não encontrado');
    if (ab.tanqueId) {
      const tanque = await this.tanquesRepo.findOne({ where: { id: ab.tanqueId, tenantId: this.tid() } });
      if (tanque) {
        tanque.saldoAtual = Number(tanque.saldoAtual) + Number(ab.litros);
        await this.tanquesRepo.save(tanque);
      }
    }
    return this.abastRepo.delete({ id, tenantId: this.tid() });
  }
}
