import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  Avaliacao,
  CategoriaServico,
  Chamado,
  ChamadoContato,
  HistoricoChamado,
  Proposta,
  TipoUsuario,
  UsuarioPrivado,
  UsuarioPublico,
} from '../types/reparo';
import { timestampParaMs } from '../utils/formatters';
import { apiValidacao } from './api';

export async function buscarUsuarioPrivado(uid: string): Promise<UsuarioPrivado | null> {
  const path = `usuarios/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'usuarios', uid));
    if (!snap.exists()) return null;
    return snap.data() as UsuarioPrivado;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function buscarUsuarioPublico(uid: string): Promise<UsuarioPublico | null> {
  const path = `usuarios_publicos/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'usuarios_publicos', uid));
    if (!snap.exists()) return null;
    return snap.data() as UsuarioPublico;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function criarPerfilInicial(params: {
  uid: string;
  nome: string;
  email: string;
  telefone: string;
  dataNascimento: string;
  tipo: TipoUsuario;
  descricao?: string;
  categorias?: CategoriaServico[];
  fotoUrl?: string;
}): Promise<void> {
  const validacao = await apiValidacao.validarCadastro({
    nome: params.nome,
    email: params.email,
    telefone: params.telefone,
    dataNascimento: params.dataNascimento,
    tipo: params.tipo,
    descricao: params.descricao ?? '',
    categorias: params.categorias ?? [],
  });

  const dados = validacao.dados;
  const now = serverTimestamp();

  const privadoPayload = {
    id: params.uid,
    nome: dados.nome,
    email: dados.email,
    telefone: dados.telefone,
    dataNascimento: dados.dataNascimento,
    tipo: dados.tipo,
    descricao: dados.descricao,
    categorias: dados.categorias,
    fotoUrl: params.fotoUrl ?? '',
    mediaAvaliacoes: 0,
    totalAvaliacoes: 0,
    totalConcluidos: 0,
    criadoEm: now,
    atualizadoEm: now,
  };

  const publicoPayload = {
    id: params.uid,
    nome: dados.nome,
    tipo: dados.tipo,
    descricao: dados.descricao,
    categorias: dados.categorias,
    fotoUrl: params.fotoUrl ?? '',
    mediaAvaliacoes: 0,
    totalAvaliacoes: 0,
    totalConcluidos: 0,
    criadoEm: now,
    atualizadoEm: now,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'usuarios', params.uid), privadoPayload);
    batch.set(doc(db, 'usuarios_publicos', params.uid), publicoPayload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `usuarios/${params.uid}`);
  }
}

export async function atualizarPerfilUsuario(params: {
  uid: string;
  nome: string;
  telefone: string;
  descricao: string;
  fotoUrl: string;
  categorias: CategoriaServico[];
}): Promise<void> {
  const validacao = await apiValidacao.validarPerfil(params);
  const dados = validacao.dados;
  const now = serverTimestamp();

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'usuarios', params.uid), {
      nome: dados.nome,
      telefone: dados.telefone,
      descricao: dados.descricao,
      fotoUrl: dados.fotoUrl,
      categorias: dados.categorias,
      atualizadoEm: now,
    });
    batch.update(doc(db, 'usuarios_publicos', params.uid), {
      nome: dados.nome,
      descricao: dados.descricao,
      fotoUrl: dados.fotoUrl,
      categorias: dados.categorias,
      atualizadoEm: now,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `usuarios/${params.uid}`);
  }
}

export async function criarChamado(params: {
  clienteId: string;
  clienteNome: string;
  titulo: string;
  descricao: string;
  categoria: CategoriaServico;
  localidade: string;
  bairro: string;
  valorEstimado: number | null;
}): Promise<string> {
  const validacao = await apiValidacao.validarChamado(params);
  const dados = validacao.dados;
  const chamadoRef = doc(collection(db, 'chamados'));
  const nowIso = new Date().toISOString();

  const historicoInicial: HistoricoChamado = {
    status: 'ABERTO',
    alteradoPor: params.clienteId,
    alteradoPorNome: params.clienteNome,
    observacao: 'Chamado publicado pelo cliente.',
    em: nowIso,
  };

  try {
    await setDoc(chamadoRef, {
      id: chamadoRef.id,
      clienteId: params.clienteId,
      clienteNome: params.clienteNome,
      titulo: dados.titulo,
      descricao: dados.descricao,
      categoria: dados.categoria,
      localidade: dados.localidade,
      bairro: dados.bairro,
      valorEstimado: dados.valorEstimado,
      status: 'ABERTO',
      prestadorContratadoId: null,
      prestadorContratadoNome: null,
      propostaAceitaId: null,
      valorContratado: null,
      avaliado: false,
      historico: [historicoInicial],
      criadoEm: serverTimestamp(),
      atualizadoEm: serverTimestamp(),
    });
    return chamadoRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `chamados/${chamadoRef.id}`);
  }
}

export async function editarChamado(params: {
  chamadoId: string;
  titulo: string;
  descricao: string;
  categoria: CategoriaServico;
  localidade: string;
  bairro: string;
  valorEstimado: number | null;
}): Promise<void> {
  const validacao = await apiValidacao.validarChamado(params);
  const dados = validacao.dados;

  try {
    await updateDoc(doc(db, 'chamados', params.chamadoId), {
      titulo: dados.titulo,
      descricao: dados.descricao,
      categoria: dados.categoria,
      localidade: dados.localidade,
      bairro: dados.bairro,
      valorEstimado: dados.valorEstimado,
      atualizadoEm: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chamados/${params.chamadoId}`);
  }
}

export async function cancelarChamado(chamado: Chamado, clienteNome: string): Promise<void> {
  await apiValidacao.validarTransicao({
    statusAtual: chamado.status,
    novoStatus: 'CANCELADO',
    papel: 'CLIENTE',
  });

  const novoHistorico: HistoricoChamado[] = [
    ...chamado.historico,
    {
      status: 'CANCELADO' as const,
      alteradoPor: chamado.clienteId,
      alteradoPorNome: clienteNome,
      observacao: 'Chamado cancelado pelo cliente antes da contratação.',
      em: new Date().toISOString(),
    },
  ].slice(-15);

  try {
    await updateDoc(doc(db, 'chamados', chamado.id), {
      status: 'CANCELADO',
      historico: novoHistorico,
      atualizadoEm: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chamados/${chamado.id}`);
  }
}

export async function enviarProposta(params: {
  chamado: Chamado;
  prestadorId: string;
  prestadorNome: string;
  valor: number;
  descricao: string;
  prazo: string;
}): Promise<string> {
  const validacao = await apiValidacao.validarProposta({
    valor: params.valor,
    descricao: params.descricao,
    prazo: params.prazo,
  });
  const dados = validacao.dados;
  const propostaId = `${params.chamado.id}__${params.prestadorId}`;
  const propostaRef = doc(db, 'propostas', propostaId);
  const chamadoRef = doc(db, 'chamados', params.chamado.id);

  try {
    await runTransaction(db, async (tx) => {
      const chamadoSnap = await tx.get(chamadoRef);
      if (!chamadoSnap.exists()) {
        throw new Error('Chamado não encontrado.');
      }
      const chamadoAtual = chamadoSnap.data() as Chamado;
      if (chamadoAtual.status !== 'ABERTO' && chamadoAtual.status !== 'EM_NEGOCIACAO') {
        throw new Error('Este chamado não está mais recebendo propostas.');
      }
      const propSnap = await tx.get(propostaRef);
      if (propSnap.exists()) {
        throw new Error('Você já enviou uma proposta para este chamado.');
      }

      const now = serverTimestamp();
      tx.set(propostaRef, {
        id: propostaId,
        chamadoId: chamadoAtual.id,
        chamadoTitulo: chamadoAtual.titulo,
        clienteId: chamadoAtual.clienteId,
        prestadorId: params.prestadorId,
        prestadorNome: params.prestadorNome,
        valor: dados.valor,
        descricao: dados.descricao,
        prazo: dados.prazo,
        status: 'PENDENTE',
        criadoEm: now,
        atualizadoEm: now,
      });

      if (chamadoAtual.status === 'ABERTO') {
        const historicoAtualizado: HistoricoChamado[] = [
          ...chamadoAtual.historico,
          {
            status: 'EM_NEGOCIACAO' as const,
            alteradoPor: params.prestadorId,
            alteradoPorNome: params.prestadorNome,
            observacao: 'Primeira proposta recebida; chamado em negociação.',
            em: new Date().toISOString(),
          },
        ].slice(-15);

        tx.update(chamadoRef, {
          status: 'EM_NEGOCIACAO',
          historico: historicoAtualizado,
          atualizadoEm: now,
        });
      }
    });
    return propostaId;
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `propostas/${propostaId}`);
  }
}

export async function aceitarProposta(params: {
  chamado: Chamado;
  propostaAceita: Proposta;
  cliente: UsuarioPrivado;
}): Promise<void> {
  await apiValidacao.validarTransicao({
    statusAtual: params.chamado.status,
    novoStatus: 'CONTRATADO',
    papel: 'CLIENTE',
  });

  const propostasClienteSnap = await getDocs(
    query(collection(db, 'propostas'), where('clienteId', '==', params.cliente.id))
  );
  const outrasPropostasIds = propostasClienteSnap.docs
    .map((d) => d.data() as Proposta)
    .filter(
      (p) =>
        p.chamadoId === params.chamado.id &&
        p.id !== params.propostaAceita.id &&
        p.status === 'PENDENTE'
    )
    .map((p) => p.id);

  try {
    await runTransaction(db, async (tx) => {
      const chamadoRef = doc(db, 'chamados', params.chamado.id);
      const chamadoSnap = await tx.get(chamadoRef);
      if (!chamadoSnap.exists()) throw new Error('Chamado não encontrado.');
      const chamadoAtual = chamadoSnap.data() as Chamado;

      if (chamadoAtual.status !== 'ABERTO' && chamadoAtual.status !== 'EM_NEGOCIACAO') {
        throw new Error('Este chamado já foi contratado ou encerrado.');
      }

      const propostaRef = doc(db, 'propostas', params.propostaAceita.id);
      const propostaSnap = await tx.get(propostaRef);
      if (!propostaSnap.exists() || (propostaSnap.data() as Proposta).status !== 'PENDENTE') {
        throw new Error('A proposta selecionada não está mais pendente.');
      }

      const now = serverTimestamp();
      const novoHistorico: HistoricoChamado[] = [
        ...chamadoAtual.historico,
        {
          status: 'CONTRATADO' as const,
          alteradoPor: params.cliente.id,
          alteradoPorNome: params.cliente.nome,
          observacao: `Proposta de ${params.propostaAceita.prestadorNome} aceita.`,
          em: new Date().toISOString(),
        },
      ].slice(-15);

      tx.update(chamadoRef, {
        status: 'CONTRATADO',
        prestadorContratadoId: params.propostaAceita.prestadorId,
        prestadorContratadoNome: params.propostaAceita.prestadorNome,
        propostaAceitaId: params.propostaAceita.id,
        valorContratado: params.propostaAceita.valor,
        historico: novoHistorico,
        atualizadoEm: now,
      });

      tx.update(propostaRef, {
        status: 'ACEITA',
        atualizadoEm: now,
      });

      for (const outraId of outrasPropostasIds) {
        tx.update(doc(db, 'propostas', outraId), {
          status: 'REJEITADA',
          atualizadoEm: now,
        });
      }

      tx.set(doc(db, 'chamados', params.chamado.id, 'contatos', params.cliente.id), {
        id: params.cliente.id,
        userId: params.cliente.id,
        nome: params.cliente.nome,
        telefone: params.cliente.telefone,
        atualizadoEm: now,
      });
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `chamados/${params.chamado.id}`);
  }
}

export async function rejeitarProposta(propostaId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'propostas', propostaId), {
      status: 'REJEITADA',
      atualizadoEm: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `propostas/${propostaId}`);
  }
}

export async function cancelarPropostaPendente(propostaId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'propostas', propostaId), {
      status: 'CANCELADA',
      atualizadoEm: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `propostas/${propostaId}`);
  }
}

export async function iniciarServico(chamado: Chamado, prestador: UsuarioPrivado): Promise<void> {
  await apiValidacao.validarTransicao({
    statusAtual: chamado.status,
    novoStatus: 'EM_ANDAMENTO',
    papel: 'PRESTADOR',
  });

  const novoHistorico: HistoricoChamado[] = [
    ...chamado.historico,
    {
      status: 'EM_ANDAMENTO' as const,
      alteradoPor: prestador.id,
      alteradoPorNome: prestador.nome,
      observacao: 'Serviço iniciado pelo prestador responsável.',
      em: new Date().toISOString(),
    },
  ].slice(-15);

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    batch.update(doc(db, 'chamados', chamado.id), {
      status: 'EM_ANDAMENTO',
      historico: novoHistorico,
      atualizadoEm: now,
    });
    batch.set(doc(db, 'chamados', chamado.id, 'contatos', prestador.id), {
      id: prestador.id,
      userId: prestador.id,
      nome: prestador.nome,
      telefone: prestador.telefone,
      atualizadoEm: now,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chamados/${chamado.id}`);
  }
}

export async function compartilharContatoPrestador(
  chamadoId: string,
  prestador: UsuarioPrivado
): Promise<void> {
  try {
    await setDoc(doc(db, 'chamados', chamadoId, 'contatos', prestador.id), {
      id: prestador.id,
      userId: prestador.id,
      nome: prestador.nome,
      telefone: prestador.telefone,
      atualizadoEm: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chamados/${chamadoId}/contatos/${prestador.id}`);
  }
}

export async function concluirServico(chamado: Chamado, cliente: UsuarioPrivado): Promise<void> {
  await apiValidacao.validarTransicao({
    statusAtual: chamado.status,
    novoStatus: 'CONCLUIDO',
    papel: 'CLIENTE',
  });

  if (!chamado.prestadorContratadoId) {
    throw new Error('Nenhum prestador vinculado a este chamado.');
  }

  const novoHistorico: HistoricoChamado[] = [
    ...chamado.historico,
    {
      status: 'CONCLUIDO' as const,
      alteradoPor: cliente.id,
      alteradoPorNome: cliente.nome,
      observacao: 'Conclusão do serviço confirmada pelo cliente.',
      em: new Date().toISOString(),
    },
  ].slice(-15);

  try {
    await runTransaction(db, async (tx) => {
      const chamadoRef = doc(db, 'chamados', chamado.id);
      const prestadorPubRef = doc(db, 'usuarios_publicos', chamado.prestadorContratadoId!);
      const prestadorPubSnap = await tx.get(prestadorPubRef);
      const now = serverTimestamp();

      tx.update(chamadoRef, {
        status: 'CONCLUIDO',
        historico: novoHistorico,
        atualizadoEm: now,
      });

      if (prestadorPubSnap.exists()) {
        const atual = prestadorPubSnap.data() as UsuarioPublico;
        tx.update(prestadorPubRef, {
          totalConcluidos: (atual.totalConcluidos ?? 0) + 1,
          ultimoChamadoConcluidoId: chamado.id,
          atualizadoEm: now,
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chamados/${chamado.id}`);
  }
}

export async function enviarAvaliacao(params: {
  chamado: Chamado;
  cliente: UsuarioPrivado;
  nota: number;
  comentario: string;
}): Promise<void> {
  const validacao = await apiValidacao.validarAvaliacao({
    nota: params.nota,
    comentario: params.comentario,
  });
  const dados = validacao.dados;

  if (!params.chamado.prestadorContratadoId) {
    throw new Error('Prestador contratado não identificado.');
  }

  const prestadorId = params.chamado.prestadorContratadoId;

  try {
    await runTransaction(db, async (tx) => {
      const chamadoRef = doc(db, 'chamados', params.chamado.id);
      const avaliacaoRef = doc(db, 'avaliacoes', params.chamado.id);
      const prestadorPubRef = doc(db, 'usuarios_publicos', prestadorId);

      const chamadoSnap = await tx.get(chamadoRef);
      const avaliacaoSnap = await tx.get(avaliacaoRef);
      const prestadorPubSnap = await tx.get(prestadorPubRef);

      if (!chamadoSnap.exists()) throw new Error('Chamado não encontrado.');
      const chamadoAtual = chamadoSnap.data() as Chamado;
      if (chamadoAtual.status !== 'CONCLUIDO') {
        throw new Error('Somente serviços concluídos podem receber avaliação.');
      }
      if (avaliacaoSnap.exists() || chamadoAtual.avaliado) {
        throw new Error('Este serviço já foi avaliado.');
      }

      const now = serverTimestamp();
      tx.set(avaliacaoRef, {
        id: params.chamado.id,
        chamadoId: params.chamado.id,
        chamadoTitulo: chamadoAtual.titulo,
        clienteId: params.cliente.id,
        clienteNome: params.cliente.nome,
        prestadorId,
        nota: dados.nota,
        comentario: dados.comentario,
        criadoEm: now,
      });

      tx.update(chamadoRef, {
        avaliado: true,
        atualizadoEm: now,
      });

      if (prestadorPubSnap.exists()) {
        const pub = prestadorPubSnap.data() as UsuarioPublico;
        const totalAnterior = pub.totalAvaliacoes ?? 0;
        const mediaAnterior = pub.mediaAvaliacoes ?? 0;
        const novoTotal = totalAnterior + 1;
        const novaMedia = Math.round(((mediaAnterior * totalAnterior + dados.nota) / novoTotal) * 100) / 100;

        tx.update(prestadorPubRef, {
          totalAvaliacoes: novoTotal,
          mediaAvaliacoes: Math.min(5, Math.max(0, novaMedia)),
          ultimoChamadoAvaliadoId: params.chamado.id,
          atualizadoEm: now,
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `avaliacoes/${params.chamado.id}`);
  }
}

// ==================== ASSINATURAS EM TEMPO REAL ====================

export function observarChamadoPorId(
  chamadoId: string,
  callback: (chamado: Chamado | null) => void
): Unsubscribe {
  const path = `chamados/${chamadoId}`;
  return onSnapshot(
    doc(db, 'chamados', chamadoId),
    (snap) => {
      callback(snap.exists() ? (snap.data() as Chamado) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function observarChamadosCliente(
  clienteId: string,
  callback: (chamados: Chamado[]) => void
): Unsubscribe {
  const path = 'chamados';
  const q = query(collection(db, 'chamados'), where('clienteId', '==', clienteId));
  return onSnapshot(
    q,
    (snap) => {
      const lista = snap.docs
        .map((d) => d.data() as Chamado)
        .sort((a, b) => timestampParaMs(b.criadoEm) - timestampParaMs(a.criadoEm));
      callback(lista);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function observarChamadosDisponiveis(
  callback: (chamados: Chamado[]) => void
): Unsubscribe {
  const path = 'chamados';
  const q = query(collection(db, 'chamados'), where('status', 'in', ['ABERTO', 'EM_NEGOCIACAO']));
  return onSnapshot(
    q,
    (snap) => {
      const lista = snap.docs
        .map((d) => d.data() as Chamado)
        .sort((a, b) => timestampParaMs(b.criadoEm) - timestampParaMs(a.criadoEm));
      callback(lista);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function observarChamadosPrestador(
  prestadorId: string,
  callback: (chamados: Chamado[]) => void
): Unsubscribe {
  const path = 'chamados';
  const q = query(
    collection(db, 'chamados'),
    where('prestadorContratadoId', '==', prestadorId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const lista = snap.docs
        .map((d) => d.data() as Chamado)
        .sort((a, b) => timestampParaMs(b.criadoEm) - timestampParaMs(a.criadoEm));
      callback(lista);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function observarPropostasCliente(
  clienteId: string,
  callback: (propostas: Proposta[]) => void
): Unsubscribe {
  const path = 'propostas';
  const q = query(collection(db, 'propostas'), where('clienteId', '==', clienteId));
  return onSnapshot(
    q,
    (snap) => {
      const lista = snap.docs
        .map((d) => d.data() as Proposta)
        .sort((a, b) => timestampParaMs(b.criadoEm) - timestampParaMs(a.criadoEm));
      callback(lista);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function observarPropostasPrestador(
  prestadorId: string,
  callback: (propostas: Proposta[]) => void
): Unsubscribe {
  const path = 'propostas';
  const q = query(collection(db, 'propostas'), where('prestadorId', '==', prestadorId));
  return onSnapshot(
    q,
    (snap) => {
      const lista = snap.docs
        .map((d) => d.data() as Proposta)
        .sort((a, b) => timestampParaMs(b.criadoEm) - timestampParaMs(a.criadoEm));
      callback(lista);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function observarAvaliacoesPrestador(
  prestadorId: string,
  callback: (avaliacoes: Avaliacao[]) => void
): Unsubscribe {
  const path = 'avaliacoes';
  const q = query(collection(db, 'avaliacoes'), where('prestadorId', '==', prestadorId));
  return onSnapshot(
    q,
    (snap) => {
      const lista = snap.docs
        .map((d) => d.data() as Avaliacao)
        .sort((a, b) => timestampParaMs(b.criadoEm) - timestampParaMs(a.criadoEm));
      callback(lista);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function observarContatosChamado(
  chamadoId: string,
  callback: (contatos: ChamadoContato[]) => void
): Unsubscribe {
  const path = `chamados/${chamadoId}/contatos`;
  return onSnapshot(
    collection(db, 'chamados', chamadoId, 'contatos'),
    (snap) => {
      callback(snap.docs.map((d) => d.data() as ChamadoContato));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function listarPrestadoresPublicos(): Promise<UsuarioPublico[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'usuarios_publicos'), where('tipo', '==', 'PRESTADOR'))
    );
    return snap.docs.map((d) => d.data() as UsuarioPublico);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'usuarios_publicos');
  }
}

export async function gerarChamadosDemonstracaoCliente(
  clienteId: string,
  clienteNome: string
): Promise<number> {
  if (!auth.currentUser || auth.currentUser.uid !== clienteId) {
    throw new Error('Acesso não autorizado.');
  }

  const exemplos: Array<{
    titulo: string;
    descricao: string;
    categoria: CategoriaServico;
    bairro: string;
    valorEstimado: number;
  }> = [
    {
      titulo: 'Troca de disjuntor e revisão do quadro elétrico',
      descricao:
        'Disjuntor do chuveiro está desarmando após 5 minutos de uso. Preciso de eletricista para avaliar fiação, conexões e substituir o disjuntor caso necessário.',
      categoria: 'Elétrica',
      bairro: 'Campolim',
      valorEstimado: 240,
    },
    {
      titulo: 'Reparo de vazamento no sifão e registro da cozinha',
      descricao:
        'Há um gotejamento constante embaixo da pia da cozinha e o registro geral está duro para fechar. Necessário vedação e possível troca do reparo.',
      categoria: 'Hidráulica',
      bairro: 'Trujillo',
      valorEstimado: 180,
    },
    {
      titulo: 'Pintura completa de sala e corredor (38 m²)',
      descricao:
        'Apartamento no terceiro andar com paredes em tinta acrílica fosca. Precisa de correção de pequenos furos de quadro, lixamento leve e duas demãos na cor branco gelo.',
      categoria: 'Pintura',
      bairro: 'Wanel Ville',
      valorEstimado: 750,
    },
    {
      titulo: 'Formatação e upgrade de SSD em notebook',
      descricao:
        'Notebook está muito lento para atividades escolares e planilhas. Preciso de backup dos documentos, instalação de SSD NVMe (já comprado) e sistema atualizado.',
      categoria: 'Informática',
      bairro: 'Éden',
      valorEstimado: 150,
    },
  ];

  try {
    const batch = writeBatch(db);
    const now = serverTimestamp();
    const nowIso = new Date().toISOString();

    for (const item of exemplos) {
      const ref = doc(collection(db, 'chamados'));
      batch.set(ref, {
        id: ref.id,
        clienteId,
        clienteNome,
        titulo: item.titulo,
        descricao: item.descricao,
        categoria: item.categoria,
        localidade: 'Sorocaba - SP',
        bairro: item.bairro,
        valorEstimado: item.valorEstimado,
        status: 'ABERTO',
        prestadorContratadoId: null,
        prestadorContratadoNome: null,
        propostaAceitaId: null,
        valorContratado: null,
        avaliado: false,
        historico: [
          {
            status: 'ABERTO',
            alteradoPor: clienteId,
            alteradoPorNome: clienteNome,
            observacao: 'Chamado de demonstração criado pelo cliente autenticado.',
            em: nowIso,
          },
        ],
        criadoEm: now,
        atualizadoEm: now,
      });
    }

    await batch.commit();
    return exemplos.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'chamados');
  }
}
