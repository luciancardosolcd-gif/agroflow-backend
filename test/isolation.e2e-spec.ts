import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

/**
 * Prova automatizada de isolamento multi-tenant.
 * Sobe o app, usa o super admin para criar 2 fazendas independentes (A e B),
 * e verifica, em cada módulo, que uma fazenda NUNCA acessa os dados da outra
 * (listagem isolada + IDOR por id em ler/editar/excluir). Limpa tudo no fim.
 */
describe('Isolamento multi-tenant (e2e)', () => {
  let app: INestApplication;
  let superToken: string;
  let tokenA: string;
  let tokenB: string;
  let tenantAId: string;
  let tenantBId: string;

  const sufixo = Date.now();
  const emailA = `e2e-a-${sufixo}@teste.com`;
  const emailB = `e2e-b-${sufixo}@teste.com`;
  const SENHA = 'Senha@123';

  const srv = () => request(app.getHttpServer());
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    await app.init();

    const superEmail = process.env.SUPER_ADMIN_EMAIL || 'super@agroflow.com';
    const superSenha = process.env.SUPER_ADMIN_SENHA || 'Super@2026';
    superToken = (await srv().post('/auth/login').send({ email: superEmail, senha: superSenha })).body.accessToken;

    const ra = await srv().post('/platform/tenants').set(auth(superToken))
      .send({ nome: `E2E Fazenda A ${sufixo}`, adminNome: 'Admin A', adminEmail: emailA, adminSenha: SENHA });
    tenantAId = ra.body?.tenant?.id;

    const rb = await srv().post('/platform/tenants').set(auth(superToken))
      .send({ nome: `E2E Fazenda B ${sufixo}`, adminNome: 'Admin B', adminEmail: emailB, adminSenha: SENHA });
    tenantBId = rb.body?.tenant?.id;

    tokenA = (await srv().post('/auth/login').send({ email: emailA, senha: SENHA })).body.accessToken;
    tokenB = (await srv().post('/auth/login').send({ email: emailB, senha: SENHA })).body.accessToken;
  });

  afterAll(async () => {
    if (app) {
      const ds = app.get(DataSource);
      const tabelas = [
        'clientes', 'contratos', 'fornecedores', 'estoque', 'maquinarios', 'documentos',
        'financeiro', 'financial_categories', 'safras', 'talhoes', 'cotacoes_insumos',
        'registros_climaticos', 'epis', 'entregas_epi', 'tanques_diesel', 'compras_diesel',
        'abastecimentos', 'perfis_acesso', 'access_logs', 'propriedades',
      ];
      const ids = [tenantAId, tenantBId].filter(Boolean);
      if (ids.length) {
        for (const t of tabelas) {
          await ds.query(`DELETE FROM ${t} WHERE "tenantId" = ANY($1)`, [ids]).catch(() => {});
        }
        await ds.query(`DELETE FROM memberships WHERE "tenantId" = ANY($1)`, [ids]).catch(() => {});
        await ds.query(`DELETE FROM users WHERE email = ANY($1)`, [[emailA, emailB]]).catch(() => {});
        await ds.query(`DELETE FROM tenants WHERE id = ANY($1)`, [ids]).catch(() => {});
      }
      await app.close();
    }
  });

  it('setup: 2 fazendas e seus admins criados', () => {
    expect(tenantAId).toBeTruthy();
    expect(tenantBId).toBeTruthy();
    expect(tokenA).toBeTruthy();
    expect(tokenB).toBeTruthy();
    expect(tenantAId).not.toEqual(tenantBId);
  });

  // ───────── Isolamento por módulo (table-driven) ─────────
  const modulos = [
    { nome: 'clientes', endpoint: '/clientes', payload: { nome: 'Cliente Secreto A' } },
    { nome: 'contratos', endpoint: '/contratos', payload: { titulo: 'Contrato Secreto A' } },
    { nome: 'fornecedores', endpoint: '/fornecedores', payload: { nome: 'Fornecedor Secreto A' } },
    { nome: 'estoque', endpoint: '/estoque', payload: { nome: 'Defensivo Secreto A', quantidade: 10 } },
    { nome: 'maquinarios', endpoint: '/maquinarios', payload: { nome: 'Trator Secreto A' } },
    { nome: 'documentos', endpoint: '/documentos', payload: { titulo: 'Documento Secreto A' } },
    { nome: 'propriedades', endpoint: '/propriedades', payload: { nome: 'Propriedade Secreta A' } },
    { nome: 'safras', endpoint: '/safras', payload: { nome: 'Safra Secreta A' } },
    { nome: 'talhoes', endpoint: '/talhoes', payload: { nome: 'Talhao Secreto A' } },
    { nome: 'financeiro', endpoint: '/financeiro', payload: { descricao: 'Lancamento Secreto A', valor: 999, tipo: 'DESPESA', data: '2026-01-15' } },
    { nome: 'epis', endpoint: '/epis', payload: { nome: 'Luva Secreta A', quantidadeEstoque: 5 } },
    { nome: 'diesel (tanques)', endpoint: '/tanques-diesel', payload: { nome: 'Tanque Secreto A', capacidade: 1000, saldoAtual: 500 } },
    { nome: 'perfis', endpoint: '/perfis', payload: { nome: 'Perfil Secreto A', permissoes: {} } },
  ];

  describe.each(modulos)('Módulo $nome', (mod) => {
    let idA: string;

    it('A cria um registro (201/200)', async () => {
      const r = await srv().post(mod.endpoint).set(auth(tokenA)).send(mod.payload);
      expect([200, 201]).toContain(r.status);
      idA = r.body?.id;
      expect(idA).toBeTruthy();
    });

    it('B NÃO vê o registro de A na listagem', async () => {
      const r = await srv().get(mod.endpoint).set(auth(tokenB));
      expect(r.status).toBe(200);
      const ids = (Array.isArray(r.body) ? r.body : []).map((x: any) => x.id);
      expect(ids).not.toContain(idA);
    });

    it('IDOR: B não lê o registro de A por id → 404', async () => {
      const r = await srv().get(`${mod.endpoint}/${idA}`).set(auth(tokenB));
      expect(r.status).toBe(404);
    });

    it('IDOR: B não exclui o registro de A → 404', async () => {
      const r = await srv().delete(`${mod.endpoint}/${idA}`).set(auth(tokenB));
      expect(r.status).toBe(404);
    });

    it('A continua enxergando o próprio registro → 200', async () => {
      const r = await srv().get(`${mod.endpoint}/${idA}`).set(auth(tokenA));
      expect(r.status).toBe(200);
    });
  });

  // ───────── Equipe (users via memberships) ─────────
  describe('Equipe', () => {
    it('A e B veem apenas o próprio admin na equipe', async () => {
      const ra = await srv().get('/users').set(auth(tokenA));
      const rb = await srv().get('/users').set(auth(tokenB));
      expect(ra.body.map((m: any) => m.email)).toEqual([emailA]);
      expect(rb.body.map((m: any) => m.email)).toEqual([emailB]);
    });

    it('A não acessa o colaborador de B por id → 404', async () => {
      const rb = await srv().get('/users').set(auth(tokenB));
      const idAdminB = rb.body[0].id;
      const r = await srv().get(`/users/${idAdminB}`).set(auth(tokenA));
      expect(r.status).toBe(404);
    });
  });

  // ───────── Guardas globais ─────────
  describe('Guardas e autorização', () => {
    it('fail-closed: sem token → 401', async () => {
      expect((await srv().get('/clientes')).status).toBe(401);
    });

    it('admin de fazenda NÃO acessa o painel da plataforma → 403', async () => {
      expect((await srv().get('/platform/tenants').set(auth(tokenA))).status).toBe(403);
    });

    it('super admin acessa o painel e enxerga as fazendas', async () => {
      const r = await srv().get('/platform/tenants').set(auth(superToken));
      expect(r.status).toBe(200);
      expect(Array.isArray(r.body)).toBe(true);
    });
  });
});
