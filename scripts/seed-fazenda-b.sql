-- Cria a Fazenda B e vincula o dono B (apenas para teste de isolamento)
INSERT INTO tenants (id, nome, plano, status, "createdAt", "updatedAt")
VALUES ('00000000-0000-0000-0000-000000000002', 'Fazenda B', 'trial', 'ativo', now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO memberships (id, "userId", "tenantId", role, "isOwner", status, "createdAt", "updatedAt")
SELECT gen_random_uuid(), u.id, '00000000-0000-0000-0000-000000000002', 'admin', true, 'ativo', now(), now()
FROM users u
WHERE u.email = 'donob@fazendab.com'
ON CONFLICT ("userId", "tenantId") DO NOTHING;
