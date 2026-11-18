import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Epi } from './epi.entity';
import { EntregaEpi } from './entrega-epi.entity';
import { TenantContextService } from '../tenants/tenant-context.service';

@Injectable()
export class EpisService {
  constructor(
    @InjectRepository(Epi)
    private episRepo: Repository<Epi>,
    @InjectRepository(EntregaEpi)
    private entregasRepo: Repository<EntregaEpi>,
    private readonly ctx: TenantContextService,
  ) {}

  private tid() {
    return this.ctx.requireTenantId();
  }

  // ───────── Catálogo de EPIs ─────────
  findAllEpis() {
    return this.episRepo.find({ where: { tenantId: this.tid() }, order: { nome: 'ASC' } });
  }

  async findOneEpi(id: string) {
    const epi = await this.episRepo.findOne({ where: { id, tenantId: this.tid() } });
    if (!epi) throw new NotFoundException('EPI não encontrado');
    return epi;
  }

  private validarEpi(data: any) {
    if (data.quantidadeEstoque != null && Number(data.quantidadeEstoque) < 0)
      throw new BadRequestException('Quantidade em estoque não pode ser negativa');
    if (data.estoqueMinimo != null && data.estoqueMinimo !== '' && Number(data.estoqueMinimo) < 0)
      throw new BadRequestException('Estoque mínimo não pode ser negativo');
    if (data.vidaUtilDias != null && data.vidaUtilDias !== '' && Number(data.vidaUtilDias) < 1)
      throw new BadRequestException('A vida útil deve ser de pelo menos 1 dia');
  }

  createEpi(data: Partial<Epi>) {
    this.validarEpi(data);
    return this.episRepo.save(this.episRepo.create({ ...data, tenantId: this.tid() }));
  }

  async updateEpi(id: string, data: Partial<Epi>) {
    this.validarEpi(data);
    const epi = await this.findOneEpi(id);
    const { tenantId, ...rest } = data as any;
    return this.episRepo.save(this.episRepo.merge(epi, rest));
  }

  async removeEpi(id: string) {
    await this.findOneEpi(id); // garante que o EPI é do tenant (404 se não)
    const temEntregas = await this.entregasRepo.count({ where: { epiId: id, tenantId: this.tid() } });
    if (temEntregas > 0)
      throw new ConflictException(
        'Este EPI tem entregas vinculadas e não pode ser excluído. Inative-o (status) em vez de excluir.',
      );
    return this.episRepo.delete({ id, tenantId: this.tid() });
  }

  // ───────── Entregas (fichas) ─────────
  findAllEntregas() {
    return this.entregasRepo.find({ where: { tenantId: this.tid() }, order: { dataEntrega: 'DESC', createdAt: 'DESC' } });
  }

  async findOneEntrega(id: string) {
    const entrega = await this.entregasRepo.findOne({ where: { id, tenantId: this.tid() } });
    if (!entrega) throw new NotFoundException('Entrega não encontrada');
    return entrega;
  }

  async createEntrega(data: any) {
    const epi = await this.findOneEpi(data.epiId); // já escopado por tenant
    const quantidade = Number(data.quantidade);

    if (!quantidade || quantidade < 1) throw new BadRequestException('A quantidade deve ser no mínimo 1');
    if (quantidade > epi.quantidadeEstoque) {
      throw new BadRequestException(
        `Estoque insuficiente de "${epi.nome}" (disponível: ${epi.quantidadeEstoque}, solicitado: ${quantidade})`,
      );
    }

    epi.quantidadeEstoque -= quantidade;
    await this.episRepo.save(epi);

    const dataEntrega = data.dataEntrega || new Date().toISOString().split('T')[0];
    let dataTrocaPrevista = data.dataTrocaPrevista || null;
    if (!dataTrocaPrevista && epi.vidaUtilDias) {
      const d = new Date(dataEntrega);
      d.setDate(d.getDate() + Number(epi.vidaUtilDias));
      dataTrocaPrevista = d.toISOString().split('T')[0];
    }

    return this.entregasRepo.save(
      this.entregasRepo.create({
        epiId: epi.id,
        epiNome: epi.nome,
        colaboradorId: data.colaboradorId,
        colaboradorNome: data.colaboradorNome,
        quantidade,
        dataEntrega,
        motivo: data.motivo || 'primeira_entrega',
        dataTrocaPrevista,
        assinado: !!data.assinado,
        observacao: data.observacao,
        status: 'entregue',
        tenantId: this.tid(),
      }),
    );
  }

  // Atualiza campos leves da ficha; devolução repõe o estoque
  async updateEntrega(id: string, data: any) {
    const entrega = await this.findOneEntrega(id); // escopado por tenant

    if (data.status && data.status !== entrega.status) {
      const epi = await this.episRepo.findOne({ where: { id: entrega.epiId, tenantId: this.tid() } });
      if (epi) {
        if (entrega.status === 'entregue' && data.status === 'devolvido') {
          epi.quantidadeEstoque += entrega.quantidade;
          await this.episRepo.save(epi);
        } else if (entrega.status === 'devolvido' && data.status === 'entregue') {
          epi.quantidadeEstoque -= entrega.quantidade;
          await this.episRepo.save(epi);
        }
      }
    }

    if (data.assinado !== undefined) entrega.assinado = !!data.assinado;
    if (data.observacao !== undefined) entrega.observacao = data.observacao;
    if (data.motivo !== undefined) entrega.motivo = data.motivo;
    if (data.status !== undefined) entrega.status = data.status;
    return this.entregasRepo.save(entrega);
  }

  async removeEntrega(id: string) {
    const entrega = await this.findOneEntrega(id); // escopado por tenant
    if (entrega.status === 'entregue') {
      const epi = await this.episRepo.findOne({ where: { id: entrega.epiId, tenantId: this.tid() } });
      if (epi) {
        epi.quantidadeEstoque += entrega.quantidade;
        await this.episRepo.save(epi);
      }
    }
    return this.entregasRepo.delete({ id, tenantId: this.tid() });
  }
}
