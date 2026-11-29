import { AlertCircle, X } from 'lucide-react';

interface ConfirmModalProps {
  aberto: boolean;
  titulo: string;
  descricao: string;
  textoConfirmar: string;
  textoCancelar?: string;
  variante?: 'primario' | 'perigo';
  carregando?: boolean;
  onConfirmar: () => void | Promise<void>;
  onCancelar: () => void;
}

export function ConfirmModal({
  aberto,
  titulo,
  descricao,
  textoConfirmar,
  textoCancelar = 'Voltar',
  variante = 'primario',
  carregando = false,
  onConfirmar,
  onCancelar,
}: ConfirmModalProps) {
  if (!aberto) return null;

  const btnCor =
    variante === 'perigo'
      ? 'bg-red-700 hover:bg-red-800 text-white'
      : 'bg-blue-700 hover:bg-blue-800 text-white';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex items-center gap-2.5">
            <AlertCircle
              className={`w-5 h-5 shrink-0 ${
                variante === 'perigo' ? 'text-red-600' : 'text-blue-700'
              }`}
            />
            <h2 id="confirm-modal-title" className="text-lg font-bold text-slate-900">
              {titulo}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancelar}
            disabled={carregando}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer"
            aria-label="Fechar janela"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed mb-6">{descricao}</p>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancelar}
            disabled={carregando}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {textoCancelar}
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={carregando}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${btnCor}`}
          >
            {carregando ? 'Processando...' : textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
