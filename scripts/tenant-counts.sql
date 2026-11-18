SELECT t AS tabela, total, sem_tenant FROM (
  SELECT 'clientes' t, count(*) total, count(*) FILTER (WHERE "tenantId" IS NULL) sem_tenant FROM clientes
  UNION ALL SELECT 'contratos', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM contratos
  UNION ALL SELECT 'fornecedores', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM fornecedores
  UNION ALL SELECT 'estoque', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM estoque
  UNION ALL SELECT 'maquinarios', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM maquinarios
  UNION ALL SELECT 'documentos', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM documentos
  UNION ALL SELECT 'financeiro', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM financeiro
  UNION ALL SELECT 'financial_categories', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM financial_categories
  UNION ALL SELECT 'safras', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM safras
  UNION ALL SELECT 'talhoes', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM talhoes
  UNION ALL SELECT 'cotacoes_insumos', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM cotacoes_insumos
  UNION ALL SELECT 'registros_climaticos', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM registros_climaticos
  UNION ALL SELECT 'epis', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM epis
  UNION ALL SELECT 'entregas_epi', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM entregas_epi
  UNION ALL SELECT 'tanques_diesel', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM tanques_diesel
  UNION ALL SELECT 'compras_diesel', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM compras_diesel
  UNION ALL SELECT 'abastecimentos', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM abastecimentos
  UNION ALL SELECT 'perfis_acesso', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM perfis_acesso
  UNION ALL SELECT 'propriedades', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM propriedades
  UNION ALL SELECT 'users', count(*), count(*) FILTER (WHERE "tenantId" IS NULL) FROM users
) s ORDER BY tabela;
