SELECT "createdAt", acao, detalhes, "tenantId"
FROM access_logs
WHERE modulo = 'Platform'
ORDER BY "createdAt" DESC
LIMIT 5;
