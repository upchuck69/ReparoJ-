import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';
import { extrairMensagemErro } from '../lib/firebase';

export function LoginPage() {
  const { entrarComEmail, entrarComGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = (location.state as { from?: string } | null)?.from || '/painel';

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    if (!email.trim() || !senha) {
      setErro('Informe seu e-mail e senha.');
      return;
    }

    setOcupado(true);
    try {
      await entrarComEmail(email, senha);
      navigate(destino, { replace: true });
    } catch (err) {
      setErro(extrairMensagemErro(err));
    } finally {
      setOcupado(false);
    }
  };

  const handleGoogle = async () => {
    setErro('');
    setOcupado(true);
    try {
      const { novoUsuario } = await entrarComGoogle();
      navigate(novoUsuario ? '/completar-perfil' : destino, { replace: true });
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
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#0B1F3A] tracking-tight">
              Entrar no ReparoJá
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Acesse sua conta para gerenciar chamados, propostas e avaliações.
            </p>
          </div>

          <button
            type="button"
            disabled={ocupado}
            onClick={handleGoogle}
            className="w-full py-2.5 px-4 border border-slate-300 hover:bg-slate-50 rounded-lg text-sm font-semibold text-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            Entrar com Google
          </button>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-slate-500">ou entre com e-mail e senha</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1">
                E-mail
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-senha" className="block text-sm font-medium text-slate-700">
                  Senha
                </label>
                <Link
                  to="/recuperar-senha"
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  Esqueci minha senha
                </Link>
              </div>
              <input
                id="login-senha"
                type="password"
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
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

            <button
              type="submit"
              disabled={ocupado}
              className="w-full py-3 px-4 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {ocupado ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          <p className="text-sm text-slate-600 text-center mt-6">
            Ainda não tem conta?{' '}
            <Link to="/cadastro" className="font-semibold text-blue-700 hover:underline">
              Criar conta
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
