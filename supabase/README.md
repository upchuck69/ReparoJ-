# Configurar o projeto Supabase do ReparoJá

Projeto vinculado: `zdzgeehfdtqtcopbrthg`

## 1. Banco de dados

O esquema inicial já foi executado no SQL Editor. Para a nova política de cadastro, execute agora, uma única vez:

`migrations/20261129240000_validate_new_accounts.sql`

Essa migration substitui o trigger de criação de perfil para exigir nome, telefone, data de nascimento válida, idade mínima de 18 anos e tipo de conta. Não cria perfis com data fictícia.

## 2. Autenticação

Em **Authentication → URL Configuration**:
- Site URL: endereço público do ReparoJá (durante desenvolvimento, `http://localhost:5173`).
- Redirect URLs: adicionar `http://localhost:5173/**` e o domínio de produção.

Em **Authentication → Providers**, habilitar Email. Para Google OAuth, configurar Client ID e Client Secret do Google Cloud e cadastrar a URL de callback mostrada pelo Supabase.

## 3. Chaves do projeto

Em **Project Settings → API Keys**, copiar a chave pública **publishable** (ou a legacy `anon`) para `VITE_SUPABASE_ANON_KEY` no ambiente do frontend. A URL já está preenchida no `.env.example`.

A chave publishable/anon é apropriada para uso no navegador com RLS. Nunca colocar chaves `secret`, `service_role`, senha do banco ou tokens privados em variáveis `VITE_`, no código-fonte ou no chat.

## 4. Ambiente local

Copiar `.env.example` para `.env.local`, preencher `VITE_SUPABASE_ANON_KEY` e instalar dependências com `bun install` (isso atualiza `bun.lock`). Depois executar `bun run dev`.

## 5. Estratégia de dados escolhida

O projeto começará com **novas contas e novos dados no Supabase**. Não será feita importação do Firebase. Contas, chamados, propostas e avaliações antigas não aparecerão no novo ambiente.

## 6. Estado da migração

O esquema SQL, políticas RLS, funções transacionais, trigger de perfil e cliente Supabase estão na branch de migração. A aplicação ainda não foi totalmente convertida: AuthContext e serviços de dados precisam ser migrados e testados antes de usar o app com novos cadastros. Não desligar/remover o Firebase até a troca do frontend estar concluída.
