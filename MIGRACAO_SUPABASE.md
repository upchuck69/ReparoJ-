# Migração Firebase → Supabase — ReparoJá

## Estado deste branch

Este branch inicia a migração com configuração local, esquema relacional inicial e políticas RLS de partida. **Não é ainda uma migração funcional da aplicação nem está pronto para implantação em produção.** O frontend e o servidor continuam dependentes do Firebase no branch principal.

## Mapeamento de dados

| Firebase/Firestore | Supabase/PostgreSQL |
|---|---|
| Firebase Authentication | Supabase Auth (auth.users) |
| usuarios | profiles_private |
| usuarios_publicos | profiles_public |
| chamados | service_requests |
| propostas | proposals |
| avaliacoes | reviews |
| chamados/{id}/contatos | request_contacts |
| fotos de perfil | Storage bucket avatars |

Os identificadores de usuários do Firebase são strings e os do Supabase Auth são UUIDs. A migração de contas exige estratégia de identidade: exportar usuários, criar/recuperar contas no Supabase e manter tabela de correspondência Firebase UID → Supabase UUID. Não converter IDs automaticamente nem descartar credenciais.

## Próximas etapas obrigatórias antes de implantação

1. Implementar @supabase/supabase-js, cliente tipado e variáveis VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.
2. Substituir AuthContext: cadastro, login, Google OAuth, confirmação de e-mail, recuperação de senha, logout e sessão persistente.
3. Substituir integralmente firestoreService.ts por serviços PostgreSQL/Realtime. Converter timestamps, nomes de campos e IDs.
4. Migrar validações de server.ts para validação no cliente e funções SQL/Edge Functions seguras. Não confiar em validação feita apenas no navegador.
5. Criar RPCs transacionais para aceitar proposta, avançar status, concluir serviço e avaliar. As políticas RLS atuais são uma base inicial e precisam ser endurecidas para impedir alterações indevidas de status e dados de reputação.
6. Criar testes automatizados para RLS e fluxos concorrentes.
7. Exportar/importar dados com relatório de contagem e reconciliação. Preservar Firebase até conferir os registros migrados.
8. Configurar OAuth Google, URLs de redirecionamento, e-mail e Storage no projeto Supabase.
9. Executar build, testes e validação ponta a ponta antes de retirar Firebase.

## Variáveis

No frontend, somente estas variáveis públicas: VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.

Nunca colocar service_role, secret de Edge Function ou credenciais privadas em VITE_*, no GitHub ou no navegador.

## Importante sobre dados

O SQL cria tabelas vazias. Ele não copia usuários, chamados, propostas, avaliações nem arquivos do Firestore. A migração dos dados precisa de exportação autenticada do Firebase Admin e importação controlada no Supabase, com correspondência de IDs e validação de integridade referencial. Não executar sobre produção antes de backup e teste em projeto separado.
