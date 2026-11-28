# Deploy — AgroFlow multi-tenant

Procedimento para publicar a branch `feature/multi-tenant-saas` em produção.
**Decisão tomada:** o banco de produção é descartável (demo) → recriamos do zero.
Backend = Railway (Docker). Frontend = Vercel.

> As migrations rodam **sozinhas no boot** (`migrationsRun: true` no AppModule).
> Num banco vazio, o deploy aplica `InitialSchema` + todas as seguintes e o
> bootstrap cria o super admin. Idempotente: num banco já migrado, não roda nada.

---

## 1. Variáveis de ambiente

### Railway (backend)
| Var | Valor |
|---|---|
| `DATABASE_URL` | (já existe — Postgres do Railway) |
| `JWT_SECRET` | **gerar um valor forte e único** (ex: `openssl rand -hex 32`) |
| `SUPER_ADMIN_EMAIL` | e-mail do super admin (ex: `admin@suaempresa.com`) |
| `SUPER_ADMIN_SENHA` | senha forte do super admin (trocar do default) |
| `PORT` | `3001` (ou a porta que o Railway injeta) |

### Vercel (frontend)
| Var | Valor |
|---|---|
| `NEXT_PUBLIC_API_URL` | URL pública do backend no Railway (ex: `https://agroflow-backend.up.railway.app`) |

> Os arquivos `.env.local` / `.env.development.local` apontam para `localhost` e
> **não** vão para a Vercel (ela usa as envs do painel). Confirme só que o
> `NEXT_PUBLIC_API_URL` do painel está no backend de produção.

---

## 2. Zerar o banco de produção (descartável)

Conecte no Postgres de produção (Railway → Postgres → Connect) e rode:

```sql
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
```

Isso apaga o schema antigo single-tenant (sem tabela de migrations). No próximo
boot do backend, as migrations criam o schema multi-tenant limpo.

---

## 3. Publicar o código

### Backend
```bash
git checkout master
git merge feature/multi-tenant-saas
git push origin master          # dispara o build/deploy no Railway
```
No boot: `migrationsRun` aplica as 9 migrations; o `SuperAdminBootstrap` cria o
super admin a partir das envs.

### Frontend
```bash
# ANTES: commitar as mudanças de tema/design ainda soltas no working tree
git add -A && git commit -m "chore(ui): ajustes de tema"
git checkout main
git merge feature/multi-tenant-saas
git push origin main            # dispara o build/deploy na Vercel
```

---

## 4. Primeiro acesso / verificação

1. Login como **super admin** (`SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_SENHA`) → cai em `/superadmin`.
2. Criar a **primeira fazenda** (tenant + admin da fazenda).
3. Login como o **admin da fazenda** → dashboard.
4. Checar isolamento e alguns módulos: Estoque, Atividades, Patrimônio, Diesel.
5. (Opcional) rodar a suíte de isolamento localmente antes do push: `npm run test:e2e`.

---

## 5. Rollback

- **Código:** no Railway/Vercel, "Redeploy" do deploy anterior (ou `git revert` + push).
- **Banco:** era demo; se algo der errado, repetir o passo 2 e redeployar.

---

## Checklist rápido

- [ ] `JWT_SECRET` forte setado no Railway
- [ ] `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_SENHA` setados no Railway
- [ ] `NEXT_PUBLIC_API_URL` na Vercel apontando pro backend do Railway
- [ ] Banco de produção zerado (passo 2)
- [ ] Mudanças de UI soltas commitadas no frontend
- [ ] `feature/multi-tenant-saas` mergeada e pushada (backend → master, frontend → main)
- [ ] Super admin loga e cria a primeira fazenda
