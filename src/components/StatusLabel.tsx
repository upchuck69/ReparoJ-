import { CheckCircle2, CircleDot, Clock, PlayCircle, UserCheck, XCircle } from 'lucide-react';
import type { StatusChamado } from '../types/reparo';
import { LABEL_STATUS_CHAMADO } from '../utils/formatters';

export function StatusLabel({ status }: { status: StatusChamado }) {
  const info = LABEL_STATUS_CHAMADO[status];

  const Icone = {
    ABERTO: CircleDot,
    EM_NEGOCIACAO: Clock,
    CONTRATADO: UserCheck,
    EM_ANDAMENTO: PlayCircle,
    CONCLUIDO: CheckCircle2,
    CANCELADO: XCircle,
  }[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${info.corTexto} whitespace-nowrap`}
    >
      <Icone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{info.texto}</span>
    </span>
  );
}
