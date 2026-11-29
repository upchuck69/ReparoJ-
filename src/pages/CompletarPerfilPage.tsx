import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';
import { extrairMensagemErro } from '../lib/firebase';
import { CATEGORIAS_SERVICO, type CategoriaServico, type TipoUsuario } from '../types/reparo';
import { calcularIdadeCliente, formatarTelefoneMask } from '../utils/formatters';

export function CompletarPerfilPage() {
  const { firebaseUser, perfil, carregando, completarCadastroGoogle, sair } = useAuth();
  const navigate = useNavigate();

  const [nome, setNome] = useState(firebaseUser?.displayName || '');
  const [telefone, setTelefone] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [tipo, setTipo] = useState<TipoUsuario>('CLIENTE');
  const [descricao, setDescricao] = useState('');
  const [categorias, setCategorias] = useState<CategoriaServico[]>([]);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (firebaseUser?.displayName && !nome) {
      setNome(firebaseUser.displayName);
    }
  }, [firebaseUser, nome]);

  if (carregando) {
    return null;
  }

  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }

  if (perfil) {
    return <Navigate to="/painel" replace />;
  }

  const toggleCategoria = (cat: CategoriaServico) => {
    setCategorias((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');

    const idade = calcularIdadeCliente(dataNascimento);
    if (idade === null || idade < 18) {
      setErro('É necessário ter no mínimo 18 anos completos para utilizar o ReparoJá.');
      return;
    }
    if (telefone.replace(/\D/g, '').length < 10) {
      setErro('Informe um telefone válido com DDD.');
      return;
    }

    setSalvando(true);
    try {
      await completarCadastroGoogle({
        nome: nome.trim(),
        telefone,
        dataNascimento,
        tipo,
        descricao: descricao.trim(),
        categorias: tipo === 'PRESTADOR' ? categorias : [],
      });
      navigate('/painel', { replace: true });
    } catch (err) {
      setErro(extrairMensagemErro(err));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 max-w-xl mx-auto w-full px-4 sm:px-6 py-10">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-[#0B1F3A]">Complete seu cadastro</h1>
              <p className="text-sm text-slate-600 mt-1">
                Conectado como <strong>{firebaseUser.email}</strong>. Selecione seu perfil e
                informe telefone e data de nascimento.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void sair()}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 whitespace-nowrap cursor-pointer"
            >
              Trocar conta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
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
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <p className="text-sm font-bold">Cliente</p>
                  <p className="text-xs text-slate-600 mt-0.5">Publicar chamados e contratar.</p>
                </button>
                <button
                  type="button"
                  onClick={() => setTipo('PRESTADOR')}
                  className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    tipo === 'PRESTADOR'
                      ? 'border-blue-700 bg-blue-50 text-[#0B1F3A]'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <p className="text-sm font-bold">Prestador</p>
                  <p className="text-xs text-slate-600 mt-0.5">Enviar propostas e atender.</p>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="cp-nome" className="block text-sm font-medium text-slate-700 mb-1">
                Nome completo *
              </label>
              <input
                id="cp-nome"
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cp-tel" className="block text-sm font-medium text-slate-700 mb-1">
                  Telefone *
                </label>
                <input
                  id="cp-tel"
                  type="tel"
                  required
                  value={telefone}
                  onChange={(e) => setTelefone(formatarTelefoneMask(e.target.value))}
                  placeholder="(15) 99999-9999"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="cp-nasc" className="block text-sm font-medium text-slate-700 mb-1">
                  Data de nascimento *
                </label>
                <input
                  id="cp-nasc"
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
                    Categorias atendidas
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {CATEGORIAS_SERVICO.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategoria(cat)}
                        className={`px-3 py-2 text-xs font-medium rounded-lg border text-left cursor-pointer ${
                          categorias.includes(cat)
                            ? 'border-blue-700 bg-blue-50 text-blue-900'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="cp-desc" className="block text-sm font-medium text-slate-700 mb-1">
                    Descrição profissional
                  </label>
                  <textarea
                    id="cp-desc"
                    rows={3}
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Especialidades e experiência em Sorocaba."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              </div>
            )}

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
              disabled={salvando}
              className="w-full py-3 px-4 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {salvando ? 'Salvando perfil...' : 'Concluir perfil e entrar'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
