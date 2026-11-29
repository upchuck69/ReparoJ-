import { supabase } from '../lib/supabase';

async function getBearerHeader(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
}

async function postJson<TResponse>(
  url: string,
  payload: unknown,
  requireToken = true
): Promise<TResponse> {
  const authHeaders = requireToken ? await getBearerHeader() : {};
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as { erro?: string } & TResponse;
  if (!res.ok) {
    throw new Error(data.erro || 'Falha na validação dos dados pelo servidor.');
  }
  return data;
}

export interface ValidacaoCadastroResult {
  valido: boolean;
  dados: {
    nome: string;
    email: string;
    telefone: string;
    dataNascimento: string;
    tipo: 'CLIENTE' | 'PRESTADOR';
    descricao: string;
    categorias: string[];
  };
}

export interface ValidacaoPerfilResult {
  valido: boolean;
  dados: {
    nome: string;
    telefone: string;
    descricao: string;
    fotoUrl: string;
    categorias: string[];
  };
}

export interface ValidacaoChamadoResult {
  valido: boolean;
  dados: {
    titulo: string;
    descricao: string;
    categoria: string;
    localidade: string;
    bairro: string;
    valorEstimado: number | null;
  };
}

export interface ValidacaoPropostaResult {
  valido: boolean;
  dados: {
    valor: number;
    descricao: string;
    prazo: string;
  };
}

export interface ValidacaoAvaliacaoResult {
  valido: boolean;
  dados: {
    nota: number;
    comentario: string;
  };
}

export const apiValidacao = {
  validarCadastro: (payload: unknown) =>
    postJson<ValidacaoCadastroResult>('/api/validacao/cadastro', payload, false),
  validarPerfil: (payload: unknown) =>
    postJson<ValidacaoPerfilResult>('/api/validacao/perfil', payload, true),
  validarChamado: (payload: unknown) =>
    postJson<ValidacaoChamadoResult>('/api/validacao/chamado', payload, true),
  validarProposta: (payload: unknown) =>
    postJson<ValidacaoPropostaResult>('/api/validacao/proposta', payload, true),
  validarTransicao: (payload: {
    statusAtual: string;
    novoStatus: string;
    papel: 'CLIENTE' | 'PRESTADOR';
  }) => postJson<{ valido: boolean }>('/api/validacao/transicao', payload, true),
  validarAvaliacao: (payload: unknown) =>
    postJson<ValidacaoAvaliacaoResult>('/api/validacao/avaliacao', payload, true),
};
