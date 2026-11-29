# Especificação de Segurança — ReparoJá (Phase 0)

## 1. Invariantes de Dados e Segurança
1. **Isolamento de PII**: E-mail, telefone e data de nascimento em `/usuarios/{userId}` são legíveis apenas pelo próprio `userId`. Contatos pós-contratação em `/chamados/{chamadoId}/contatos/{contatoId}` são acessíveis apenas pelo `clienteId` ou `prestadorContratadoId` do chamado pai.
2. **Imutabilidade de Perfil (Anti-Escalonamento)**: Nenhum usuário pode alterar seu `tipo` (`CLIENTE` ou `PRESTADOR`), `id`, `email`, `dataNascimento`, `criadoEm` ou manipular diretamente `mediaAvaliacoes`, `totalAvaliacoes` e `totalConcluidos`.
3. **Propriedade de Chamados**: Apenas usuários com `tipo == 'CLIENTE'` podem criar chamados (`clienteId == request.auth.uid`). Apenas o cliente dono pode editar, cancelar (antes da contratação), contratar ou concluir o chamado.
4. **Unicidade de Propostas**: O ID da proposta é obrigatoriamente `{chamadoId}__{prestadorId}`. Apenas usuários com `tipo == 'PRESTADOR'` podem enviar propostas, e somente quando o chamado está `ABERTO` ou `EM_NEGOCIACAO`.
5. **Contratação Atômica**: Aceitar uma proposta exige atualização simultânea do chamado para `CONTRATADO` e da proposta aceita para `ACEITA` na mesma transação (`getAfter`).
6. **Transições de Estado Válidas**:
   - `ABERTO` -> `EM_NEGOCIACAO`, `CONTRATADO`, `CANCELADO`
   - `EM_NEGOCIACAO` -> `CONTRATADO`, `CANCELADO`
   - `CONTRATADO` -> `EM_ANDAMENTO` (somente pelo `prestadorContratadoId`)
   - `EM_ANDAMENTO` -> `CONCLUIDO` (somente pelo `clienteId`)
   - `CONCLUIDO` e `CANCELADO` são estados terminais para alterações operacionais.
7. **Avaliação Única**: O ID da avaliação é obrigatoriamente `{chamadoId}`. Somente o `clienteId` de um chamado `CONCLUIDO` pode criar uma única avaliação (`nota` inteira entre 1 e 5).

## 2. "Dirty Dozen" — Payloads Maliciosos que Devem Retornar PERMISSION_DENIED
1. **Escalonamento de perfil no update**: Cliente tenta atualizar `/usuarios/{uid}` com `{ tipo: 'PRESTADOR' }`.
2. **Shadow field (Ghost field)**: Usuário envia `{ titulo: '...', campoFantasma: true }` em `/chamados/{id}`.
3. **Leitura de PII de terceiros**: Usuário A tenta `get` ou `list` em `/usuarios/{userB}`.
4. **Falsificação de autoria**: Usuário A tenta criar chamado com `clienteId: userB`.
5. **Proposta por conta CLIENTE**: Usuário `CLIENTE` tenta criar documento em `/propostas/{id}`.
6. **Proposta duplicada / ID fora do padrão**: Prestador tenta criar proposta com ID aleatório diferente de `{chamadoId}__{uid}`.
7. **Proposta em chamado CONTRATADO ou CANCELADO**: Prestador tenta criar proposta quando o chamado já foi contratado.
8. **Aceitação de proposta por terceiros**: Prestador ou outro cliente tenta atualizar `status` da proposta para `ACEITA`.
9. **Salto inválido de estado**: Prestador tenta mudar chamado diretamente de `ABERTO` para `CONCLUIDO`.
10. **Conclusão por prestador**: Prestador tenta atualizar chamado de `EM_ANDAMENTO` para `CONCLUIDO`.
11. **Avaliação duplicada ou em chamado não concluído**: Cliente tenta criar avaliação em `/avaliacoes/{chamadoId}` quando `status != 'CONCLUIDO'` ou com nota `6`.
12. **Manipulação direta de reputação**: Prestador tenta atualizar `/usuarios_publicos/{uid}` alterando `mediaAvaliacoes: 5` ou `totalConcluidos: 99`.
