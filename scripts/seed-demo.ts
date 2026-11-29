/**
 * Procedimento seguro de inicialização de dados de demonstração do ReparoJá.
 *
 * Cria (de forma idempotente, sem sobrescrever dados reais existentes):
 * - 2 clientes fictícios (Ana Paula Mendes e Carlos Eduardo Ribeiro)
 * - 2 prestadores fictícios (Marcos Vinícius Silva e Fernanda Costa Lima)
 * - 4 chamados de categorias diferentes em Sorocaba - SP
 * - Propostas com valores variados
 * - 1 serviço EM_ANDAMENTO
 * - 1 serviço CONCLUIDO com avaliação de 5 estrelas
 *
 * Requisitos:
 * - Executar via Node/tsx com credenciais Application Default (IAM) em projeto Google Cloud padrão:
 *   npx tsx scripts/seed-demo.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

interface FirebaseConfigFile {
  projectId: string;
  firestoreDatabaseId?: string;
}

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseConfigFile;

const app = getApps().length ? getApps()[0] : initializeApp({ projectId: config.projectId });
const adminAuth = getAuth(app);
const db =
  config.firestoreDatabaseId && config.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, config.firestoreDatabaseId)
    : getFirestore(app);

async function garantirUsuarioDemo(params: {
  uid: string;
  email: string;
  nome: string;
  telefone: string;
  dataNascimento: string;
  tipo: 'CLIENTE' | 'PRESTADOR';
  descricao: string;
  categorias: string[];
  mediaAvaliacoes: number;
  totalAvaliacoes: number;
  totalConcluidos: number;
}) {
  try {
    await adminAuth.getUser(params.uid);
  } catch {
    const senhaTemporaria = `Demo#${Math.random().toString(36).slice(2, 10)}99`;
    await adminAuth.createUser({
      uid: params.uid,
      email: params.email,
      emailVerified: true,
      displayName: params.nome,
      password: senhaTemporaria,
    });
  }

  const now = FieldValue.serverTimestamp();
  const privRef = db.collection('usuarios').doc(params.uid);
  const pubRef = db.collection('usuarios_publicos').doc(params.uid);

  const privSnap = await privRef.get();
  if (!privSnap.exists) {
    await privRef.set({
      id: params.uid,
      nome: params.nome,
      email: params.email,
      telefone: params.telefone,
      dataNascimento: params.dataNascimento,
      tipo: params.tipo,
      descricao: params.descricao,
      categorias: params.categorias,
      fotoUrl: '',
      mediaAvaliacoes: params.mediaAvaliacoes,
      totalAvaliacoes: params.totalAvaliacoes,
      totalConcluidos: params.totalConcluidos,
      criadoEm: now,
      atualizadoEm: now,
    });
  }

  const pubSnap = await pubRef.get();
  if (!pubSnap.exists) {
    await pubRef.set({
      id: params.uid,
      nome: params.nome,
      tipo: params.tipo,
      descricao: params.descricao,
      categorias: params.categorias,
      fotoUrl: '',
      mediaAvaliacoes: params.mediaAvaliacoes,
      totalAvaliacoes: params.totalAvaliacoes,
      totalConcluidos: params.totalConcluidos,
      criadoEm: now,
      atualizadoEm: now,
    });
  }
}

async function main() {
  console.log('Inicializando cenário de demonstração ReparoJá...');

  await garantirUsuarioDemo({
    uid: 'demo_cliente_ana',
    email: 'ana.demo@reparoja.exemplo.br',
    nome: 'Ana Paula Mendes',
    telefone: '(15) 99111-1001',
    dataNascimento: '1992-04-15',
    tipo: 'CLIENTE',
    descricao: 'Moradora do Campolim, Sorocaba.',
    categorias: [],
    mediaAvaliacoes: 0,
    totalAvaliacoes: 0,
    totalConcluidos: 0,
  });

  await garantirUsuarioDemo({
    uid: 'demo_cliente_carlos',
    email: 'carlos.demo@reparoja.exemplo.br',
    nome: 'Carlos Eduardo Ribeiro',
    telefone: '(15) 99222-2002',
    dataNascimento: '1988-09-22',
    tipo: 'CLIENTE',
    descricao: 'Morador da Vila Santana, Sorocaba.',
    categorias: [],
    mediaAvaliacoes: 0,
    totalAvaliacoes: 0,
    totalConcluidos: 0,
  });

  await garantirUsuarioDemo({
    uid: 'demo_prestador_marcos',
    email: 'marcos.demo@reparoja.exemplo.br',
    nome: 'Marcos Vinícius Silva',
    telefone: '(15) 99333-3003',
    dataNascimento: '1985-06-10',
    tipo: 'PRESTADOR',
    descricao: 'Eletricista e técnico em eletrodomésticos com 10 anos de experiência em Sorocaba.',
    categorias: ['Elétrica', 'Eletrodomésticos'],
    mediaAvaliacoes: 5,
    totalAvaliacoes: 1,
    totalConcluidos: 1,
  });

  await garantirUsuarioDemo({
    uid: 'demo_prestador_fernanda',
    email: 'fernanda.demo@reparoja.exemplo.br',
    nome: 'Fernanda Costa Lima',
    telefone: '(15) 99444-4004',
    dataNascimento: '1990-11-03',
    tipo: 'PRESTADOR',
    descricao: 'Especialista em hidráulica, pintura e manutenção residencial completa.',
    categorias: ['Hidráulica', 'Pintura', 'Construção e reformas'],
    mediaAvaliacoes: 0,
    totalAvaliacoes: 0,
    totalConcluidos: 0,
  });

  const now = FieldValue.serverTimestamp();
  const iso = new Date().toISOString();

  // Chamado 1: ABERTO (Informática)
  await db
    .collection('chamados')
    .doc('demo_chamado_aberto')
    .set(
      {
        id: 'demo_chamado_aberto',
        clienteId: 'demo_cliente_ana',
        clienteNome: 'Ana Paula Mendes',
        titulo: 'Instalação de roteador mesh e cabeamento de escritório',
        descricao:
          'Preciso passar cabo de rede da sala até o quarto de estudos e configurar dois pontos mesh.',
        categoria: 'Informática',
        localidade: 'Sorocaba - SP',
        bairro: 'Campolim',
        valorEstimado: 220,
        status: 'ABERTO',
        prestadorContratadoId: null,
        prestadorContratadoNome: null,
        propostaAceitaId: null,
        valorContratado: null,
        avaliado: false,
        historico: [
          {
            status: 'ABERTO',
            alteradoPor: 'demo_cliente_ana',
            alteradoPorNome: 'Ana Paula Mendes',
            observacao: 'Chamado publicado pelo cliente.',
            em: iso,
          },
        ],
        criadoEm: now,
        atualizadoEm: now,
      },
      { merge: false }
    )
    .catch(() => undefined);

  // Chamado 2: EM_NEGOCIACAO (Pintura) com 2 propostas de valores variados
  await db
    .collection('chamados')
    .doc('demo_chamado_negociacao')
    .set({
      id: 'demo_chamado_negociacao',
      clienteId: 'demo_cliente_carlos',
      clienteNome: 'Carlos Eduardo Ribeiro',
      titulo: 'Pintura de quarto e correção de umidade na parede',
      descricao:
        'Quarto de 12 m² precisando de raspagem leve em um canto com descascamento e duas demãos de tinta.',
      categoria: 'Pintura',
      localidade: 'Sorocaba - SP',
      bairro: 'Vila Santana',
      valorEstimado: 500,
      status: 'EM_NEGOCIACAO',
      prestadorContratadoId: null,
      prestadorContratadoNome: null,
      propostaAceitaId: null,
      valorContratado: null,
      avaliado: false,
      historico: [
        {
          status: 'ABERTO',
          alteradoPor: 'demo_cliente_carlos',
          alteradoPorNome: 'Carlos Eduardo Ribeiro',
          observacao: 'Chamado publicado pelo cliente.',
          em: iso,
        },
        {
          status: 'EM_NEGOCIACAO',
          alteradoPor: 'demo_prestador_fernanda',
          alteradoPorNome: 'Fernanda Costa Lima',
          observacao: 'Primeira proposta recebida; chamado em negociação.',
          em: iso,
        },
      ],
      criadoEm: now,
      atualizadoEm: now,
    });

  await db
    .collection('propostas')
    .doc('demo_chamado_negociacao__demo_prestador_fernanda')
    .set({
      id: 'demo_chamado_negociacao__demo_prestador_fernanda',
      chamadoId: 'demo_chamado_negociacao',
      chamadoTitulo: 'Pintura de quarto e correção de umidade na parede',
      clienteId: 'demo_cliente_carlos',
      prestadorId: 'demo_prestador_fernanda',
      prestadorNome: 'Fernanda Costa Lima',
      valor: 480,
      descricao: 'Inclui raspagem, fundo preparador e duas demãos de tinta acrílica.',
      prazo: '2 dias úteis',
      status: 'PENDENTE',
      criadoEm: now,
      atualizadoEm: now,
    });

  await db
    .collection('propostas')
    .doc('demo_chamado_negociacao__demo_prestador_marcos')
    .set({
      id: 'demo_chamado_negociacao__demo_prestador_marcos',
      chamadoId: 'demo_chamado_negociacao',
      chamadoTitulo: 'Pintura de quarto e correção de umidade na parede',
      clienteId: 'demo_cliente_carlos',
      prestadorId: 'demo_prestador_marcos',
      prestadorNome: 'Marcos Vinícius Silva',
      valor: 560,
      descricao: 'Atendimento no fim de semana com proteção completa dos móveis.',
      prazo: '1 dia útil',
      status: 'PENDENTE',
      criadoEm: now,
      atualizadoEm: now,
    });

  // Chamado 3: EM_ANDAMENTO (Hidráulica)
  await db
    .collection('chamados')
    .doc('demo_chamado_andamento')
    .set({
      id: 'demo_chamado_andamento',
      clienteId: 'demo_cliente_ana',
      clienteNome: 'Ana Paula Mendes',
      titulo: 'Troca de caixa acoplada e reparo de registro',
      descricao: 'Vazamento contínuo no vaso sanitário do banheiro social.',
      categoria: 'Hidráulica',
      localidade: 'Sorocaba - SP',
      bairro: 'Campolim',
      valorEstimado: 250,
      status: 'EM_ANDAMENTO',
      prestadorContratadoId: 'demo_prestador_fernanda',
      prestadorContratadoNome: 'Fernanda Costa Lima',
      propostaAceitaId: 'demo_chamado_andamento__demo_prestador_fernanda',
      valorContratado: 235,
      avaliado: false,
      historico: [
        {
          status: 'ABERTO',
          alteradoPor: 'demo_cliente_ana',
          alteradoPorNome: 'Ana Paula Mendes',
          observacao: 'Chamado publicado.',
          em: iso,
        },
        {
          status: 'CONTRATADO',
          alteradoPor: 'demo_cliente_ana',
          alteradoPorNome: 'Ana Paula Mendes',
          observacao: 'Proposta de Fernanda Costa Lima aceita.',
          em: iso,
        },
        {
          status: 'EM_ANDAMENTO',
          alteradoPor: 'demo_prestador_fernanda',
          alteradoPorNome: 'Fernanda Costa Lima',
          observacao: 'Serviço iniciado pelo prestador responsável.',
          em: iso,
        },
      ],
      criadoEm: now,
      atualizadoEm: now,
    });

  // Chamado 4: CONCLUIDO com avaliação (Elétrica)
  await db
    .collection('chamados')
    .doc('demo_chamado_concluido')
    .set({
      id: 'demo_chamado_concluido',
      clienteId: 'demo_cliente_carlos',
      clienteNome: 'Carlos Eduardo Ribeiro',
      titulo: 'Substituição de tomadas antigas e revisão do chuveiro',
      descricao: 'Troca de 4 tomadas para o padrão novo e conector cerâmico do chuveiro.',
      categoria: 'Elétrica',
      localidade: 'Sorocaba - SP',
      bairro: 'Vila Santana',
      valorEstimado: 200,
      status: 'CONCLUIDO',
      prestadorContratadoId: 'demo_prestador_marcos',
      prestadorContratadoNome: 'Marcos Vinícius Silva',
      propostaAceitaId: 'demo_chamado_concluido__demo_prestador_marcos',
      valorContratado: 190,
      avaliado: true,
      historico: [
        {
          status: 'ABERTO',
          alteradoPor: 'demo_cliente_carlos',
          alteradoPorNome: 'Carlos Eduardo Ribeiro',
          observacao: 'Chamado publicado.',
          em: iso,
        },
        {
          status: 'CONTRATADO',
          alteradoPor: 'demo_cliente_carlos',
          alteradoPorNome: 'Carlos Eduardo Ribeiro',
          observacao: 'Proposta de Marcos Vinícius Silva aceita.',
          em: iso,
        },
        {
          status: 'EM_ANDAMENTO',
          alteradoPor: 'demo_prestador_marcos',
          alteradoPorNome: 'Marcos Vinícius Silva',
          observacao: 'Serviço iniciado.',
          em: iso,
        },
        {
          status: 'CONCLUIDO',
          alteradoPor: 'demo_cliente_carlos',
          alteradoPorNome: 'Carlos Eduardo Ribeiro',
          observacao: 'Conclusão confirmada pelo cliente.',
          em: iso,
        },
      ],
      criadoEm: now,
      atualizadoEm: now,
    });

  await db
    .collection('avaliacoes')
    .doc('demo_chamado_concluido')
    .set({
      id: 'demo_chamado_concluido',
      chamadoId: 'demo_chamado_concluido',
      chamadoTitulo: 'Substituição de tomadas antigas e revisão do chuveiro',
      clienteId: 'demo_cliente_carlos',
      clienteNome: 'Carlos Eduardo Ribeiro',
      prestadorId: 'demo_prestador_marcos',
      nota: 5,
      comentario: 'Atendimento pontual, serviço limpo e explicou tudo com clareza.',
      criadoEm: now,
    });

  console.log('Dados de demonstração cadastrados com sucesso.');
}

main().catch((err) => {
  console.error('Erro ao inicializar dados de demonstração:', err);
  process.exit(1);
});
