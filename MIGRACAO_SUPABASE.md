# Migração Firebase → Supabase — ReparoJá

## Decisão de dados

A implantação começa com **novas contas e novos dados no Supabase**. Não será importado o conteúdo antigo do Firebase. Os dados antigos permanecem no Firebase, mas não aparecem no novo ambiente.

## Estado do código na branch `migration/supabase-foundation`

- [x] Esquema PostgreSQL inicial e políticas RLS.
- [x] Funções transacionais de contratação, transição de serviço e avaliação.
- [x] AuthContext convertido para Supabase Auth.
- [x] Serviços de dados convertidos para Postgres + Supabase Realtime.
- [x] Validações da API Express passaram a verificar access tokens Supabase.
- [x] RPCs de edição de chamados e resposta a propostas.
- [x] Fluxo de conclusão de perfil Google OAuth.
- [ ] Executar no Supabase as migrations `20261129241000_google_profile_completion.sql` e `20261129242000_complete_workflows_realtime.sql`, nessa ordem.
- [ ] Instalar dependências e atualizar/validar o lockfile.
- [ ] Executar build, typecheck e testes ponta a ponta em ambiente real.
- [ ] Configurar Google OAuth, SMTP/confirmação de e-mail e domínio de produção.
- [ ] Conectar upload de avatar ao Storage (a interface ainda aceita URL de foto).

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

## Segurança e ressalvas

- Frontend e servidor usam somente a chave pública publishable/anon, com RLS habilitado.
- Não expor `service_role`, chaves secret, senha do banco ou tokens privados.
- Contratação, transições, avaliações, edição e resposta de propostas usam RPCs protegidas por identidade.
- O código ainda precisa de build e testes com credenciais reais; não está validado para produção.
- O Firebase não deve ser excluído/desativado até confirmar que nenhuma parte do projeto depende dele.
