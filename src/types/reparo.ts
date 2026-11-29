import type { Timestamp } from 'firebase/firestore';

export type TipoUsuario = 'CLIENTE' | 'PRESTADOR';

export const CATEGORIAS_SERVICO = [
  'Elétrica',
  'Hidráulica',
  'Pintura',
  'Construção e reformas',
  'Marcenaria',
  'Informática',
  'Eletrodomésticos',
  'Outros serviços',
] as const;

export type CategoriaServico = (typeof CATEGORIAS_SERVICO)[number];

export const BAIRROS_SOROCABA = [
  'Campolim',
  'Centro',
  'Trujillo',
  'Éden',
  'Wanel Ville',
  'Jardim Faculdade',
  'Vila Santana',
  'Santa Rosália',
  'Cerrado',
  'Além Ponte',
  'Vila Hortência',
  'Jardim Simus',
  'Ipiranga',
  'Brigadeiro Tobias',
  'Aparecidinha',
  'Outro bairro de Sorocaba',
] as const;

export type StatusChamado =
  | 'ABERTO'
  | 'EM_NEGOCIACAO'
  | 'CONTRATADO'
  | 'EM_ANDAMENTO'
  | 'CONCLUIDO'
  | 'CANCELADO';

export type StatusProposta = 'PENDENTE' | 'ACEITA' | 'REJEITADA' | 'CANCELADA';

export interface HistoricoChamado {
  status: StatusChamado;
  alteradoPor: string;
  alteradoPorNome: string;
  observacao: string;
  em: string;
}

export interface UsuarioPrivado {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  dataNascimento: string;
  tipo: TipoUsuario;
  descricao: string;
  categorias: CategoriaServico[];
  fotoUrl: string;
  mediaAvaliacoes: number;
  totalAvaliacoes: number;
  totalConcluidos: number;
  criadoEm: Timestamp;
  atualizadoEm: Timestamp;
}

export interface UsuarioPublico {
  id: string;
  nome: string;
  tipo: TipoUsuario;
  descricao: string;
  categorias: CategoriaServico[];
  fotoUrl: string;
  mediaAvaliacoes: number;
  totalAvaliacoes: number;
  totalConcluidos: number;
  ultimoChamadoConcluidoId?: string;
  ultimoChamadoAvaliadoId?: string;
  criadoEm: Timestamp;
  atualizadoEm: Timestamp;
}

export interface Chamado {
  id: string;
  clienteId: string;
  clienteNome: string;
  titulo: string;
  descricao: string;
  categoria: CategoriaServico;
  localidade: string;
  bairro: string;
  valorEstimado: number | null;
  status: StatusChamado;
  prestadorContratadoId: string | null;
  prestadorContratadoNome: string | null;
  propostaAceitaId: string | null;
  valorContratado: number | null;
  avaliado: boolean;
  historico: HistoricoChamado[];
  criadoEm: Timestamp;
  atualizadoEm: Timestamp;
}

export interface ChamadoContato {
  id: string;
  userId: string;
  nome: string;
  telefone: string;
  atualizadoEm: Timestamp;
}

export interface Proposta {
  id: string;
  chamadoId: string;
  chamadoTitulo: string;
  clienteId: string;
  prestadorId: string;
  prestadorNome: string;
  valor: number;
  descricao: string;
  prazo: string;
  status: StatusProposta;
  criadoEm: Timestamp;
  atualizadoEm: Timestamp;
}

export interface Avaliacao {
  id: string;
  chamadoId: string;
  chamadoTitulo: string;
  clienteId: string;
  clienteNome: string;
  prestadorId: string;
  nota: number;
  comentario: string;
  criadoEm: Timestamp;
}
