# Implantação automatizada — ReparoJá

## Situação atual do repositório

O branch `main` ainda contém a implementação Firebase (incluindo `firebase`, `firebase-admin`, `src/lib/firebase.ts`, `src/services/firestoreService.ts`, `server.ts` e regras Firestore). Ele **não** contém `supabase/config.toml), migrações SQL nem Edge Functions Supabase.

Por segurança, o instalador encerra antes de autenticar ou alterar qualquer infraestrutura quando detecta esses componentes. Ele não converte Firebase em Supabase: a migração funcional do frontend, autenticação, persistência, regras e backend precisa estar concluída e testada primeiro.

## Preparação

1. Instale Git for Windows, Node.js LTS, Bun e Supabase CLI.
2. Clone o repositório e entre na pasta:
   `git clone https://github.com/upchuck69/ReparoJ-.git`
3. Depois que a migração Supabase estiver presente no código, execute:
   `powershell -ExecutionPolicy Bypass -File .\scripts\instalar-reparoja.ps1`
4. O script solicita o Project Ref (identificador público do projeto, não uma chave) e usa `supabase login` para autenticação interativa.

## O que o instalador faz (quando o projeto estiver migrado)

- Verifica ferramentas necessárias e lockfile.
- Recusa implantação enquanto dependências Firebase ou arquivos Supabase ausentes forem detectados.
- Vincula o projeto Supabase escolhido.
- Aplica migrações versionadas com `supabase db push`.
- Publica cada diretório de função em `supabase/functions`.
- Instala dependências travadas, executa TypeScript e build Vite.
- Opcionalmente publica `dist` no Cloudflare Pages com Wrangler quando chamado com `-DeployCloudflare`.

## Segurança

- Nunca commite `.env`, tokens, chaves privadas ou `service_role`.
- A chave `service_role`/secret jamais pode ser exposta no navegador ou em variáveis `VITE_*`.
- Não coloque credenciais de pagamentos ou KYC enquanto essas integrações estiverem desativadas.
- Configure variáveis públicas `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` somente no ambiente de build do frontend.
- Configure segredos de Edge Functions pelo mecanismo de secrets do Supabase; não os escreva em arquivos versionados.
- O script não cria contas, não ativa OAuth e não aceita credenciais por linha de comando.
- Faça primeiro a implantação em um projeto Supabase de teste. Revise RLS, Auth, Storage, Realtime e fluxos transacionais antes de usar dados reais.

## Próxima etapa obrigatória

Migrar o código da aplicação Firebase para Supabase e adicionar:
- `supabase/config.toml`
- migrações SQL revisadas e testadas
- Edge Functions necessárias
- testes de RLS e fluxos críticos
- configuração frontend Supabase e remoção das dependências Firebase obsoletas

Somente depois disso o instalador poderá executar a implantação real.
