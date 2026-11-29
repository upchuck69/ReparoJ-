# Configurar o projeto Supabase do ReparoJá

Projeto vinculado: `zdzgeehfdtqtcopbrthg`.

## 1. Banco de dados

O usuário confirmou que executou a migração complementar `supabase/migrations/20261129241000_supabase_app_workflows.sql` e recebeu `Success`.

O conjunto de migrations do repositório, em ordem, é:
1. `20261129230000_initial_schema.sql`
2. `20261129233000_secure_workflows.sql`
3. `20261129234500_auth_profiles.sql`
4. `20261129240000_validate_new_accounts.sql`
5. `20261129241000_supabase_app_workflows.sql`

Não execute novamente as migrations já aplicadas. Não existe migration `20261129242000_complete_workflows_realtime.sql` neste repositório.

## 2. Autenticação

Em **Authentication → URL Configuration**, configure:
- Site URL: URL pública atual da aplicação.
- Redirect URLs: URL pública da aplicação com `/**` e, se necessário, `http://localhost:3000/**` para desenvolvimento.

Em **Authentication → Providers**:
- Habilite Email.
- Para Google, habilite o provider e configure Client ID e Client Secret do Google Cloud. Cadastre no Google a callback URL exibida pelo Supabase.

O cadastro por e-mail pode exigir confirmação antes do primeiro login. No Google, o usuário autentica primeiro e conclui telefone, nascimento e tipo de conta na tela de perfil.

## 3. Chaves e ambiente

Em **Project Settings → API Keys**, copie a chave pública **publishable** (ou legacy `anon`). Preencha no ambiente de execução:
- `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para o navegador.
- `SUPABASE_URL` e `SUPABASE_ANON_KEY` para o servidor Express.

A URL e a chave pública são iguais nos dois pares. Nunca coloque chaves `secret`, `service_role`, senha do banco ou tokens privados em variáveis `VITE_` ou no GitHub.

## 4. Executar localmente

1. Copie `.env.example` para `.env.local`.
2. Preencha as quatro variáveis acima.
3. Execute `npm install`.
4. Execute `npm run dev`.
5. Abra `http://localhost:3000`.

## 5. Dados e migração

A decisão é começar com **novas contas e novos dados no Supabase**, sem importar dados antigos do Firebase. Os dados antigos permanecem no Firebase e não aparecem no novo ambiente.

## 6. O que ainda falta antes de produção

- Confirmar as quatro variáveis Supabase no ambiente que publica a aplicação.
- Configurar Site URL e Redirect URLs reais no Supabase.
- Configurar Google OAuth se o login Google for utilizado.
- Configurar SMTP confiável e testar confirmação e recuperação de e-mail.
- Testar cadastro, login, recuperação de senha e o fluxo Google OAuth.
- Testar o fluxo completo de chamados, propostas, contratação, andamento, conclusão e avaliação com duas contas.
- Conectar o upload de avatar ao Storage (a interface ainda aceita URL de foto).
- Confirmar o domínio e a publicação final.

O CI do GitHub Actions aprovou `npm install`, `npm run lint` e `npm run build` para a branch de migração. Isso valida compilação, mas não substitui testes ponta a ponta no Supabase real.

Não considerar produção pronta antes desses testes. O Firebase não deve ser excluído enquanto houver dependências remanescentes.
