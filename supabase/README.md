# Configurar o projeto Supabase do ReparoJá

Projeto vinculado: `zdzgeehfdtqtcopbrthg`

## 1. Banco de dados

As migrations anteriores já foram aplicadas:
- `20261129230000_initial_schema.sql`
- `20261129233000_secure_workflows.sql`
- `20261129234500_auth_profiles.sql`
- `20261129240000_validate_new_accounts.sql`

**Etapa pendente:** execute uma única vez no SQL Editor o conteúdo de:
`migrations/20261129241000_supabase_app_workflows.sql`

Ela cria o fluxo de perfil para Google OAuth, RPCs para editar chamados e responder propostas, atualizações de contato, proteção para contas CLIENTE e publicação Realtime das tabelas.

## 2. Autenticação

Em **Authentication → URL Configuration**:
- Site URL: `http://localhost:3000` para desenvolvimento com o servidor Express.
- Redirect URLs: `http://localhost:3000/**` e o domínio de produção.

Em **Authentication → Providers**:
- Habilite Email.
- Para Google, habilite o provider e configure Client ID e Client Secret do Google Cloud. Cadastre no Google a callback URL exibida pelo Supabase.

O cadastro por e-mail pode exigir confirmação antes do primeiro login. O Google OAuth permite completar telefone, nascimento e tipo de conta na tela de perfil.

## 3. Chaves e ambiente

Em **Project Settings → API Keys**, copie a chave pública **publishable** (ou legacy `anon`). Preencha os dois pares no arquivo local:
- `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para o navegador.
- `SUPABASE_URL` e `SUPABASE_ANON_KEY` para o servidor Express.

Os valores da URL e chave pública são os mesmos. A chave publishable/anon é apropriada com RLS. Nunca coloque chaves `secret`, `service_role`, senha do banco ou tokens privados em variáveis `VITE_` ou no GitHub.

## 4. Executar localmente

1. Copie `.env.example` para `.env.local`.
2. Preencha os quatro valores acima.
3. Execute `bun install` (ou `npm install`) para atualizar o lockfile.
4. Execute `bun run dev` (ou `npm run dev`).
5. Abra `http://localhost:3000`.

## 5. Dados e migração

A decisão é começar com **novas contas e novos dados no Supabase**, sem importar dados antigos do Firebase. Dados antigos permanecem no Firebase e não aparecem no novo ambiente.

## 6. Limitações que ainda exigem configuração/teste

- Google OAuth depende de configurar o provider no painel Supabase e no Google Cloud.
- Confirmação de e-mail e recuperação de senha dependem das URLs e do SMTP configurados no Supabase.
- Upload de avatar ainda não foi conectado à interface; o perfil aceita URL de foto.
- Não considerar produção pronta até passar no build e nos testes ponta a ponta de cadastro, login, chamados, propostas, contratação, andamento, conclusão e avaliação.
