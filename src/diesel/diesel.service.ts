import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TanqueDiesel } from './tanque-diesel.entity';
import { CompraDiesel } from './compra-diesel.entity';
import { Abastecimento } from './abastecimento.entity';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class DieselService {
  constructor(
    @InjectRepository(TanqueDiesel)
    private tanquesRepo: Repository<TanqueDiesel>,
    @InjectRepository(CompraDiesel)
    private comprasRepo: Repository<CompraDiesel>,
    @InjectRepository(Abastecimento)
    private abastRepo: Repository<Abastecimento>,
    private readonly ctx: TenantContextService,
  ) {}

  private tid() {
    return this.ctx.requireTenantId();
  }

  // ───────── Tanques ─────────
  findAllTanques() {
    return this.tanquesRepo.find({ where: { tenantId: this.tid() }, order: { nome: 'ASC' } });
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
        fornecedor: data.fornecedor || null,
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
    if (data.tanqueId) {
      tanque = await this.findOneTanque(data.tanqueId); // escopado por tenant
      if (litros > Number(tanque.saldoAtual)) {
        throw new BadRequestException(
          `Saldo insuficiente no tanque "${tanque.nome}" (disponível: ${tanque.saldoAtual} L, solicitado: ${litros} L)`,
        );
      }
      tanque.saldoAtual = Number(tanque.saldoAtual) - litros;
      await this.tanquesRepo.save(tanque);
    }

    const precoLitro = data.precoLitro != null && data.precoLitro !== '' ? Number(data.precoLitro) : null;
    const valorTotal =
      data.valorTotal != null && data.valorTotal !== ''
        ? Number(data.valorTotal)
        : precoLitro != null
        ? Number((litros * precoLitro).toFixed(2))
        : null;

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
