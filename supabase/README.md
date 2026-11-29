# Configurar o projeto Supabase do ReparoJá

Projeto vinculado: `zdzgeehfdtqtcopbrthg`

## 1. Banco de dados

O esquema base e as migrations iniciais já foram aplicados no projeto:
- `20261129230000_initial_schema.sql`
- `20261129233000_secure_workflows.sql`
- `20261129234500_auth_profiles.sql`
- `20261129240000_validate_new_accounts.sql`

**Ainda é necessário executar, nesta ordem, no SQL Editor do Supabase:**
1. `supabase/migrations/20261129241000_google_profile_completion.sql`
2. `supabase/migrations/20261129242000_complete_workflows_realtime.sql`

Essas duas migrations corrigem o cadastro com Google OAuth, criam o RPC de conclusão de perfil, completam as operações de edição de chamados e resposta a propostas e habilitam as tabelas no Realtime. Não execute novamente o SQL base já aplicado.

## 2. Autenticação

Em **Authentication → URL Configuration**:
- Site URL: `http://localhost:3000` para desenvolvimento com o servidor Express.
- Redirect URLs: `http://localhost:3000/**` e o domínio de produção.

Em **Authentication → Providers**:
- Habilite Email.
- Para Google, habilite o provider e configure Client ID e Client Secret do Google Cloud. Cadastre no Google a callback URL exibida pelo Supabase.

O cadastro por e-mail pode exigir confirmação antes do primeiro login. No Google, o usuário autentica primeiro e conclui telefone, nascimento e tipo de conta na tela de perfil.

## 3. Chaves e ambiente

Em **Project Settings → API Keys**, copie a chave pública **publishable** (ou legacy `anon`). Preencha:
- `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para o navegador.
- `SUPABASE_URL` e `SUPABASE_ANON_KEY` para o servidor Express.

A URL e a chave pública são iguais nos dois pares. Nunca coloque chaves `secret`, `service_role`, senha do banco ou tokens privados em variáveis `VITE_` ou no GitHub.

## 4. Executar localmente

1. Copie `.env.example` para `.env.local`.
2. Preencha as quatro variáveis acima.
3. Execute `bun install` (ou `npm install`) para instalar dependências e atualizar o lockfile.
4. Execute `bun run dev` (ou `npm run dev`).
5. Abra `http://localhost:3000`.

## 5. Dados e migração

A decisão é começar com **novas contas e novos dados no Supabase**, sem importar dados antigos do Firebase. Os dados antigos permanecem no Firebase e não aparecem no novo ambiente.

## 6. O que ainda falta antes de produção

- Executar as duas migrations novas indicadas na seção 1.
- Instalar dependências e confirmar build/typecheck.
- Testar cadastro, confirmação de e-mail, login, recuperação de senha e Google OAuth.
- Testar o fluxo completo de chamados, propostas, contratação, andamento, conclusão e avaliação com duas contas.
- Configurar domínio, SMTP e credenciais OAuth de produção.
- Conectar upload de avatar ao Storage (a interface ainda aceita URL de foto).

Não considerar produção pronta antes desses testes. O Firebase não deve ser excluído enquanto houver dependências remanescentes.
