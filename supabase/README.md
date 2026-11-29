# Configurar o projeto Supabase do ReparoJá

Projeto vinculado: `zdzgeehfdtqtcopbrthg`

## 1. Aplicar o banco de dados

No painel do Supabase, abra **SQL Editor → New query** e execute os arquivos, nesta ordem:

1. `migrations/20261129230000_initial_schema.sql`
2. `migrations/20261129233000_secure_workflows.sql`
3. `migrations/20261129234500_auth_profiles.sql`

Execute um arquivo por vez e confirme que cada consulta terminou sem erro. As migrations criam tabelas vazias; elas não importam dados do Firebase.

## 2. Configurar autenticação

Em **Authentication → URL Configuration**:
- Site URL: endereço público do ReparoJá (durante desenvolvimento, `http://localhost:5173`).
- Redirect URLs: adicionar `http://localhost:5173/**` e o domínio de produção.

Em **Authentication → Providers**, habilitar Email. Para Google OAuth, configurar Client ID e Client Secret do Google Cloud e cadastrar a URL de callback mostrada pelo Supabase.

## 3. Chaves do projeto

Em **Project Settings → API Keys**, copiar a chave pública **publishable** (ou a legacy `anon`) para `VITE_SUPABASE_ANON_KEY` no ambiente do frontend. A URL já está preenchida no `.env.example`.

A chave publishable/anon foi feita para uso no navegador e não deve ser confundida com a chave `secret` ou `service_role`. Nunca colocar chaves secretas em variáveis com prefixo `VITE_`, no código-fonte, em commits ou no navegador.

## 4. Ambiente local

Copiar `.env.example` para `.env.local`, preencher `VITE_SUPABASE_ANON_KEY` e instalar dependências com `bun install` (isso atualiza `bun.lock`). Depois executar `bun run dev`.

## 5. Estado atual

O cliente Supabase e o esquema SQL foram adicionados à branch de migração. A aplicação ainda usa Firebase Auth/Firestore em seus fluxos atuais. Não remover credenciais nem dados do Firebase até a substituição completa dos serviços, importação de dados, testes de autenticação, RLS e build.
