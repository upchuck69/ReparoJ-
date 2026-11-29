import type { Timestamp } from 'firebase/firestore';
import type { StatusChamado, StatusProposta } from '../types/reparo';

export function formatarMoeda(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) {
    return 'A combinar';
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor);
}

export function formatarDataBR(
  valor: Timestamp | Date | string | null | undefined
): string {
  if (!valor) return '—';
  let data: Date;
  if (typeof valor === 'string') {
    data = new Date(valor);
  } else if (valor instanceof Date) {
    data = valor;
  } else if (typeof (valor as Timestamp).toDate === 'function') {
    data = (valor as Timestamp).toDate();
  } else {
    return '—';
  }
  if (Number.isNaN(data.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(data);
}

export function formatarDataHoraBR(
  valor: Timestamp | Date | string | null | undefined
): string {
  if (!valor) return '—';
  let data: Date;
  if (typeof valor === 'string') {
    data = new Date(valor);
  } else if (valor instanceof Date) {
    data = valor;
  } else if (typeof (valor as Timestamp).toDate === 'function') {
    data = (valor as Timestamp).toDate();
  } else {
    return '—';
  }
  if (Number.isNaN(data.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(data);
}

export function formatarTelefoneMask(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 11);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

export function timestampParaMs(valor: Timestamp | null | undefined): number {
  if (!valor) return 0;
  if (typeof (valor as Timestamp).toMillis === 'function') return (valor as Timestamp).toMillis();
  const data = new Date(valor as unknown as string);
  return Number.isNaN(data.getTime()) ? 0 : data.getTime();
}

export function calcularIdadeCliente(dataNascimento: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataNascimento)) return null;
  const [anoStr, mesStr, diaStr] = dataNascimento.split('-');
  const ano = Number(anoStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);
  const nascimento = new Date(ano, mes - 1, dia);
  if (Number.isNaN(nascimento.getTime())) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - ano;
  const m = hoje.getMonth() + 1 - mes;
  if (m < 0 || (m === 0 && hoje.getDate() < dia)) {
    idade -= 1;
  }
  return idade;
}

export const LABEL_STATUS_CHAMADO: Record<
  StatusChamado,
  { texto: string; corTexto: string; borda: string; fundo: string }
> = {
  ABERTO: {
    texto: 'Aberto',
    corTexto: 'text-blue-800',
    borda: 'border-blue-200',
    fundo: 'bg-blue-50',
  },
  EM_NEGOCIACAO: {
    texto: 'Em negociação',
    corTexto: 'text-amber-800',
    borda: 'border-amber-200',
    fundo: 'bg-amber-50',
  },
  CONTRATADO: {
    texto: 'Contratado',
    corTexto: 'text-indigo-800',
    borda: 'border-indigo-200',
    fundo: 'bg-indigo-50',
  },
  EM_ANDAMENTO: {
    texto: 'Em andamento',
    corTexto: 'text-sky-800',
    borda: 'border-sky-200',
    fundo: 'bg-sky-50',
  },
  CONCLUIDO: {
    texto: 'Concluído',
    corTexto: 'text-emerald-800',
    borda: 'border-emerald-200',
    fundo: 'bg-emerald-50',
  },
  CANCELADO: {
    texto: 'Cancelado',
    corTexto: 'text-slate-600',
    borda: 'border-slate-200',
    fundo: 'bg-slate-100',
  },
};

export const LABEL_STATUS_PROPOSTA: Record<
  StatusProposta,
  { texto: string; corTexto: string }
> = {
  PENDENTE: { texto: 'Pendente', corTexto: 'text-amber-700' },
  ACEITA: { texto: 'Aceita', corTexto: 'text-emerald-700' },
  REJEITADA: { texto: 'Rejeitada', corTexto: 'text-slate-500' },
  CANCELADA: { texto: 'Cancelada', corTexto: 'text-slate-500' },
};
