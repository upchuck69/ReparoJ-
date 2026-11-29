# Migração Firebase → Supabase — ReparoJá

## Decisão de dados

A implantação será iniciada com **novas contas e novos dados no Supabase**. Não será importado o conteúdo antigo do Firebase. Os dados antigos permanecerão no Firebase até que o projeto decida descartá-los; eles não estarão disponíveis na nova aplicação.

## Estado atual

- [x] Projeto Supabase associado ao ReparoJá.
- [x] Esquema PostgreSQL inicial aplicado pelo usuário.
- [x] Políticas RLS e funções transacionais criadas.
- [x] Cliente `@supabase/supabase-js` adicionado ao branch.
- [x] Trigger para criar perfil privado e público no cadastro.
- [x] Migration adicional para validar os metadados e exigir idade mínima de 18 anos.
- [ ] Executar a migration adicional `20261129240000_validate_new_accounts.sql` no SQL Editor.
- [ ] Migrar AuthContext para Supabase Auth.
- [ ] Migrar todos os métodos e assinaturas em tempo real de `firestoreService.ts`.
- [ ] Ajustar servidor/API, autenticação, upload de avatar e variáveis de ambiente.
- [ ] Atualizar lockfile, executar lint/build e testar cadastro, login, chamados, propostas, contratação, andamento, conclusão e avaliação.
- [ ] Configurar OAuth Google e domínio de produção, se usados.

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
| Fotos de perfil | Storage bucket `avatars` |

## Segurança

- O frontend usa apenas a chave publishable/anon com RLS.
- Nunca expor `service_role`, `secret`, senha do banco ou tokens privados.
- Operações de contratação, transição de status e avaliação devem usar as RPCs protegidas, não atualizações diretas no cliente.
- A aplicação não deve ser considerada pronta para produção até todos os fluxos serem migrados e testados.
