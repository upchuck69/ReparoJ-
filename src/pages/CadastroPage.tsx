import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';
import { extrairMensagemErro } from '../lib/firebase';
import { CATEGORIAS_SERVICO, type CategoriaServico, type TipoUsuario } from '../types/reparo';
import { calcularIdadeCliente, formatarTelefoneMask } from '../utils/formatters';

export function CadastroPage() {
  const [searchParams] = useSearchParams();
  const tipoInicial = searchParams.get('tipo') === 'PRESTADOR' ? 'PRESTADOR' : 'CLIENTE';
  const catInicial = searchParams.get('categoria') as CategoriaServico | null;

  const { cadastrarComEmail, entrarComGoogle } = useAuth();
  const navigate = useNavigate();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [tipo, setTipo] = useState<TipoUsuario>(tipoInicial);
  const [descricao, setDescricao] = useState('');
  const [categorias, setCategorias] = useState<CategoriaServico[]>(
    catInicial && CATEGORIAS_SERVICO.includes(catInicial) ? [catInicial] : []
  );
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const toggleCategoria = (cat: CategoriaServico) => {
    setCategorias((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    if (nome.trim().length < 2) {
      setErro('Informe seu nome completo.');
      return;
    }
    const idade = calcularIdadeCliente(dataNascimento);
    if (idade === null || idade < 18) {
      setErro('Você precisa ter no mínimo 18 anos completos para criar uma conta no ReparoJá.');
      return;
    }
    if (telefone.replace(/\D/g, '').length < 10) {
      setErro('Informe um telefone válido com DDD.');
      return;
    }
    if (senha.length < 6) {
      setErro('A senha deve conter no mínimo 6 caracteres.');
      return;
    }
    if (senha !== confirmarSenha) {
      setErro('As senhas digitadas não coincidem.');
      return;
    }

    setEnviando(true);
    try {
      await cadastrarComEmail({
        nome: nome.trim(),
        email: email.trim(),
        telefone,
        dataNascimento,
        tipo,
        senha,
        descricao: descricao.trim(),
        categorias: tipo === 'PRESTADOR' ? categorias : [],
      });
      navigate('/painel');
    } catch (err) {
      setErro(extrairMensagemErro(err));
    } finally {
      setEnviando(false);
    }
  };

  const handleGoogle = async () => {
    setErro('');
    setEnviando(true);
    try {
      const { novoUsuario } = await entrarComGoogle();
      navigate(novoUsuario ? '/completar-perfil' : '/painel');
    } catch (err) {
      setErro(extrairMensagemErro(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 py-10 lg:py-14">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#0B1F3A] tracking-tight">
              Criar conta no ReparoJá
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Escolha seu tipo de perfil e preencha seus dados. Idade mínima: 18 anos.
            </p>
          </div>

          <button
            type="button"
            disabled={enviando}
            onClick={handleGoogle}
            className="w-full py-2.5 px-4 border border-slate-300 hover:bg-slate-50 rounded-lg text-sm font-semibold text-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <span>Continuar com conta Google</span>
          </button>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-slate-500">ou cadastre com e-mail e senha</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Tipo de conta *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTipo('CLIENTE')}
                  className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    tipo === 'CLIENTE'
                      ? 'border-blue-700 bg-blue-50 text-[#0B1F3A]'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-bold">Sou Cliente</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Quero publicar chamados e contratar profissionais.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setTipo('PRESTADOR')}
                  className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    tipo === 'PRESTADOR'
                      ? 'border-blue-700 bg-blue-50 text-[#0B1F3A]'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-bold">Sou Prestador</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Quero enviar propostas e realizar serviços.
                  </p>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="nome" className="block text-sm font-medium text-slate-700 mb-1">
                  Nome completo *
                </label>
                <input
                  id="nome"
                  type="text"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Maria Clara Almeida"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
                  E-mail *
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div>
                <label htmlFor="telefone" className="block text-sm font-medium text-slate-700 mb-1">
                  Telefone (WhatsApp) *
                </label>
                <input
                  id="telefone"
                  type="tel"
                  required
                  value={telefone}
                  onChange={(e) => setTelefone(formatarTelefoneMask(e.target.value))}
                  placeholder="(15) 99999-9999"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="dataNascimento"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Data de nascimento (mínimo 18 anos) *
                </label>
                <input
                  id="dataNascimento"
                  type="date"
                  required
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
            </div>

            {tipo === 'PRESTADOR' && (
              <div className="space-y-4 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Categorias de serviço atendidas
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {CATEGORIAS_SERVICO.map((cat) => {
                      const selecionada = categorias.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleCategoria(cat)}
                          className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer ${
                            selecionada
                              ? 'border-blue-700 bg-blue-50 text-blue-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="descricao" className="block text-sm font-medium text-slate-700 mb-1">
                    Descrição profissional (opcional)
                  </label>
                  <textarea
                    id="descricao"
                    rows={3}
                    maxLength={1000}
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Conte sua experiência, região de atendimento em Sorocaba e diferenciais."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="senha" className="block text-sm font-medium text-slate-700 mb-1">
                  Senha (mín. 6 caracteres) *
                </label>
                <input
                  id="senha"
                  type="password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <div>
                <label
                  htmlFor="confirmarSenha"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Confirmar senha *
                </label>
                <input
                  id="confirmarSenha"
                  type="password"
                  required
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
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
              disabled={enviando}
              className="w-full py-3 px-4 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {enviando ? 'Criando conta...' : 'Concluir cadastro'}
            </button>
          </form>

          <p className="text-sm text-slate-600 text-center mt-6">
            Já possui uma conta?{' '}
            <Link to="/login" className="font-semibold text-blue-700 hover:underline">
              Entrar agora
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
