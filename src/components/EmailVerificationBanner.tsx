import { MailCheck, RefreshCw, Send } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { extrairMensagemErro } from '../lib/firebase';

export function EmailVerificationBanner() {
  const { firebaseUser, reenviarVerificacaoEmail, recarregarVerificacaoEmail } = useAuth();
  const [statusMsg, setStatusMsg] = useState('');
  const [erroMsg, setErroMsg] = useState('');
  const [ocupado, setOcupado] = useState(false);

  if (!firebaseUser || firebaseUser.emailVerified) {
    return null;
  }

  const handleReenviar = async () => {
    setOcupado(true);
    setErroMsg('');
    setStatusMsg('');
    try {
      await reenviarVerificacaoEmail();
      setStatusMsg('Novo e-mail de verificação enviado. Confira sua caixa de entrada e spam.');
    } catch (err) {
      setErroMsg(extrairMensagemErro(err));
    } finally {
      setOcupado(false);
    }
  };

  const handleRecarregar = async () => {
    setOcupado(true);
    setErroMsg('');
    setStatusMsg('');
    try {
      const verificado = await recarregarVerificacaoEmail();
      if (verificado) {
        setStatusMsg('E-mail confirmado com sucesso!');
      } else {
        setErroMsg('O e-mail ainda consta como não verificado. Clique no link enviado para sua caixa de entrada.');
      }
    } catch (err) {
      setErroMsg(extrairMensagemErro(err));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
            <MailCheck className="w-4 h-4 shrink-0" />
            <span>Confirme seu e-mail para publicar chamados ou enviar propostas</span>
          </div>
          <p className="text-xs sm:text-sm text-amber-800 leading-relaxed">
            Por segurança, o banco de dados em nuvem exige e-mail verificado para gravações. Enviamos um link para{' '}
            <strong>{firebaseUser.email}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={ocupado}
            onClick={handleReenviar}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-900 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            Reenviar link
          </button>
          <button
            type="button"
            disabled={ocupado}
            onClick={handleRecarregar}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-amber-800 hover:bg-amber-900 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Já confirmei
          </button>
        </div>
      </div>

      {statusMsg && <p className="mt-2 text-xs font-medium text-emerald-800">{statusMsg}</p>}
      {erroMsg && <p className="mt-2 text-xs font-medium text-red-700">{erroMsg}</p>}
    </div>
  );
}
