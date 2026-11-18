-- ============================================================================
-- Backfill multi-tenant: migra todos os dados pré-existentes para um tenant
-- "legado", de forma NÃO-destrutiva e idempotente.
-- Estratégia: nullable -> backfill -> (NOT NULL/FK vêm na migration formal).
-- Pode rodar quantas vezes quiser (ON CONFLICT / WHERE tenantId IS NULL).
-- ============================================================================

BEGIN;

-- 1) Tenant legado (UUID fixo para referência)
INSERT INTO tenants (id, nome, plano, status, "createdAt", "updatedAt")
VALUES ('00000000-0000-0000-0000-000000000001', 'Fazenda Legada (migração)', 'legado', 'ativo', now(), now())
ON CONFLICT (id) DO NOTHING;

-- 2) Carimba tenantId nos registros existentes (só onde está nulo = preserva o resto)
UPDATE clientes              SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE contratos             SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE fornecedores          SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE estoque               SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE maquinarios           SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE documentos            SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE financeiro            SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE financial_categories  SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE safras                SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE talhoes               SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE cotacoes_insumos      SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE registros_climaticos  SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE epis                  SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE entregas_epi          SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE tanques_diesel        SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE compras_diesel        SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE abastecimentos        SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE perfis_acesso         SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE access_logs           SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE propriedades          SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE users                 SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;

-- 3) Cria uma membership para cada usuário existente (role = perfil atual;
--    owner para admins; herda as permissões granulares já existentes)
INSERT INTO memberships (id, "userId", "tenantId", role, permissoes, "isOwner", status, "createdAt", "updatedAt")
SELECT gen_random_uuid(),
       u.id,
       '00000000-0000-0000-0000-000000000001',
       COALESCE(u.perfil, 'operador'),
       u.permissoes,
       (u.perfil = 'admin'),
       'ativo',
       now(), now()
FROM users u
WHERE NOT EXISTS (
  SELECT 1 FROM memberships m
  WHERE m."userId" = u.id AND m."tenantId" = '00000000-0000-0000-0000-000000000001'
);

-- 4) Índices de tenant (performance das consultas multi-tenant)
CREATE INDEX IF NOT EXISTS idx_clientes_tenant             ON clientes("tenantId");
CREATE INDEX IF NOT EXISTS idx_contratos_tenant            ON contratos("tenantId");
CREATE INDEX IF NOT EXISTS idx_fornecedores_tenant         ON fornecedores("tenantId");
CREATE INDEX IF NOT EXISTS idx_estoque_tenant              ON estoque("tenantId");
CREATE INDEX IF NOT EXISTS idx_maquinarios_tenant          ON maquinarios("tenantId");
CREATE INDEX IF NOT EXISTS idx_documentos_tenant           ON documentos("tenantId");
CREATE INDEX IF NOT EXISTS idx_financeiro_tenant           ON financeiro("tenantId");
CREATE INDEX IF NOT EXISTS idx_financial_categories_tenant ON financial_categories("tenantId");
CREATE INDEX IF NOT EXISTS idx_safras_tenant               ON safras("tenantId");
CREATE INDEX IF NOT EXISTS idx_talhoes_tenant              ON talhoes("tenantId");
CREATE INDEX IF NOT EXISTS idx_cotacoes_insumos_tenant     ON cotacoes_insumos("tenantId");
CREATE INDEX IF NOT EXISTS idx_registros_climaticos_tenant ON registros_climaticos("tenantId");
CREATE INDEX IF NOT EXISTS idx_epis_tenant                 ON epis("tenantId");
CREATE INDEX IF NOT EXISTS idx_entregas_epi_tenant         ON entregas_epi("tenantId");
CREATE INDEX IF NOT EXISTS idx_tanques_diesel_tenant       ON tanques_diesel("tenantId");
CREATE INDEX IF NOT EXISTS idx_compras_diesel_tenant       ON compras_diesel("tenantId");
CREATE INDEX IF NOT EXISTS idx_abastecimentos_tenant       ON abastecimentos("tenantId");
CREATE INDEX IF NOT EXISTS idx_perfis_acesso_tenant        ON perfis_acesso("tenantId");
CREATE INDEX IF NOT EXISTS idx_access_logs_tenant          ON access_logs("tenantId");
CREATE INDEX IF NOT EXISTS idx_propriedades_tenant         ON propriedades("tenantId");

COMMIT;
