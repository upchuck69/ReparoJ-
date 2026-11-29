# Migração Firebase → Supabase — ReparoJá

## Decisão de dados

A implantação será iniciada com **novas contas e novos dados no Supabase**. Não será importado o conteúdo antigo do Firebase. Os dados antigos permanecem no Firebase, mas não aparecem no novo ambiente.

## Estado do código na branch `migration/supabase-foundation`

- [x] Projeto Supabase associado ao ReparoJá.
- [x] Esquema PostgreSQL inicial e políticas RLS.
- [x] Funções transacionais de contratação, transição de serviço e avaliação.
- [x] Trigger de criação de perfis com validação de idade e dados.
- [x] Cliente `@supabase/supabase-js`.
- [x] AuthContext convertido para Supabase Auth.
- [x] Serviços de dados convertidos para Postgres + Supabase Realtime.
- [x] Validações da API Express passaram a verificar access tokens do Supabase.
- [x] RPCs adicionais para completar perfil Google, editar chamados e responder propostas.
- [ ] Executar no Supabase a migration `20261129241000_supabase_app_workflows.sql`.
- [ ] Preencher `.env.local` e instalar dependências para atualizar o lockfile.
- [ ] Executar build e testes ponta a ponta em ambiente real.
- [ ] Configurar Google OAuth, SMTP/confirmação de e-mail e domínio de produção.
- [ ] Conectar upload de avatar ao Storage (atualmente o perfil aceita URL de foto).

## Mapeamento

| Firebase/Firestore | Supabase/PostgreSQL |
|---|---|
| Firebase Authentication | Supabase Auth (`auth.users`) |
| `usuarios` | `profiles_private` |
| `usuarios_publicos` | `profiles_public` |
| `chamados` | `service_requests` |
| `propostas` | `proposals` |
| `avaliacoes` | `reviews` |
| `chamados/{id}/contatos` | `request_contacts` |

## Segurança

- Frontend e servidor usam apenas a chave pública publishable/anon com RLS.
- Não expor `service_role`, chaves secret, senha do banco ou tokens privados.
- Contratação, transições de status, avaliações, edição de chamados e respostas a propostas usam RPCs protegidas.
- O Firebase não deve ser excluído/desativado até validar que nenhuma outra parte do projeto depende dele.
- O código ainda precisa de build e testes com credenciais reais; a migração não deve ser chamada de pronta para produção antes disso.
