import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';
import { extrairMensagemErro } from '../lib/firebase';

export function RecuperarSenhaPage() {
  const { recuperarSenha } = useAuth();
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    setEnviado(false);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErro('Informe um endereço de e-mail válido.');
      return;
    }

    setOcupado(true);
    try {
      await recuperarSenha(email);
      setEnviado(true);
    } catch (err) {
      setErro(extrairMensagemErro(err));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 max-w-md mx-auto w-full px-4 sm:px-6 py-12 lg:py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs">
          <h1 className="text-2xl font-bold text-[#0B1F3A] tracking-tight mb-2">
            Recuperar senha
          </h1>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Informe o e-mail cadastrado no ReparoJá. Enviaremos um link oficial do Firebase
            Authentication para redefinição da sua senha.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="rec-email" className="block text-sm font-medium text-slate-700 mb-1">
                E-mail cadastrado
              </label>
              <input
                id="rec-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            {erro && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
              >
                {erro}
              </div>
            )}

            {enviado && (
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
                Se este e-mail estiver cadastrado, um link de redefinição foi enviado. Verifique
                sua caixa de entrada e spam.
              </div>
            )}

            <button
              type="submit"
              disabled={ocupado}
              className="w-full py-3 px-4 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {ocupado ? 'Enviando...' : 'Enviar link de recuperação'}
            </button>
          </form>

          <p className="text-sm text-slate-600 text-center mt-6">
            Lembrou sua senha?{' '}
            <Link to="/login" className="font-semibold text-blue-700 hover:underline">
              Voltar para o login
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
