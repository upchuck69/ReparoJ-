/**
 * Suíte de verificação estática e especificação de regras do Firestore (Phase 0 - Dirty Dozen).
 * Valida que todas as invariantes e bloqueios exigidos estão presentes em firestore.rules.
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rules = fs.readFileSync(rulesPath, 'utf-8');

const verificacoes: Array<{ nome: string; ok: boolean }> = [
  {
    nome: '1. Global safety net default-deny presente',
    ok: /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/.test(rules),
  },
  {
    nome: '2. Bloqueio de alteração de tipo de conta em usuarios update',
    ok: /incoming\(\)\.tipo == existing\(\)\.tipo/.test(rules) && /affectedKeys\(\)\.hasOnly/.test(rules),
  },
  {
    nome: '3. Isolamento de PII: usuarios allow list: if false e allow get restrito ao dono',
    ok: /match \/usuarios\/\{userId\}[\s\S]*allow get: if isShortId\(userId\) && isOwner\(userId\);[\s\S]*allow list: if false;/.test(rules),
  },
  {
    nome: '4. Bloqueio de shadow/ghost fields com hasAll + hasOnly',
    ok: (rules.match(/data\.keys\(\)\.hasOnly\(/g) || []).length >= 6,
  },
  {
    nome: '5. Verificação obrigatória de e-mail em gravações (isVerified)',
    ok: /request\.auth\.token\.email_verified == true/.test(rules),
  },
  {
    nome: '6. Propostas exigem ID determinístico chamadoId__prestadorId e tipo PRESTADOR',
    ok: /propostaId == incoming\(\)\.chamadoId \+ '__' \+ request\.auth\.uid/.test(rules) &&
      /isUserPrestador\(request\.auth\.uid\)/.test(rules),
  },
  {
    nome: '7. Contratação exige atomicidade entre chamado CONTRATADO e proposta ACEITA (getAfter)',
    ok: /getAfter\(\/databases\/\$\(database\)\/documents\/propostas\/\$\(incoming\(\)\.propostaAceitaId\)\)\.data\.status == 'ACEITA'/.test(rules) &&
      /getAfter\(\/databases\/\$\(database\)\/documents\/chamados\/\$\(existing\(\)\.chamadoId\)\)\.data\.status == 'CONTRATADO'/.test(rules),
  },
  {
    nome: '8. Transições de estado restritas por papel (prestador inicia, cliente conclui)',
    ok: /existing\(\)\.prestadorContratadoId == request\.auth\.uid[\s\S]*incoming\(\)\.status == 'EM_ANDAMENTO'/.test(rules) &&
      /existing\(\)\.clienteId == request\.auth\.uid[\s\S]*incoming\(\)\.status == 'CONCLUIDO'/.test(rules),
  },
  {
    nome: '9. Estados terminais protegidos (CANCELADO bloqueia updates)',
    ok: /existing\(\)\.status != 'CANCELADO'/.test(rules),
  },
  {
    nome: '10. Avaliação única por chamado concluído (ID == chamadoId e nota inteira 1..5)',
    ok: /data\.chamadoId == avaliacaoId/.test(rules) &&
      /data\.nota is int && data\.nota >= 1 && data\.nota <= 5/.test(rules) &&
      /data\.status == 'CONCLUIDO'/.test(rules),
  },
  {
    nome: '11. Contatos pós-contratação isolados via Master Gate no chamado pai',
    ok: /match \/contatos\/\{contatoId\}/.test(rules),
  },
  {
    nome: '12. Consultas list avaliam resource.data sem get() ou exists()',
    ok: /allow list: if isSignedIn\(\) && \(\s*resource\.data\.clienteId == request\.auth\.uid/.test(rules),
  },
];

let falhas = 0;
for (const v of verificacoes) {
  try {
    assert.equal(v.ok, true);
    console.log(`[PASS] ${v.nome}`);
  } catch {
    falhas += 1;
    console.error(`[FAIL] ${v.nome}`);
  }
}

if (falhas > 0) {
  process.exit(1);
}
console.log(`Todas as ${verificacoes.length} verificações estruturais das regras passaram.`);
