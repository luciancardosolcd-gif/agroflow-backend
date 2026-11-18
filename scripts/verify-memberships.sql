SELECT u.email, m.role, m."isOwner", m.status, t.nome AS tenant
FROM memberships m
JOIN users u ON u.id = m."userId"
JOIN tenants t ON t.id = m."tenantId";
