import { Star, User } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { extrairMensagemErro } from '../lib/firebase';
import {
  atualizarPerfilUsuario,
  observarAvaliacoesPrestador,
} from '../services/firestoreService';
import { CATEGORIAS_SERVICO, type Avaliacao, type CategoriaServico } from '../types/reparo';
import { formatarDataBR, formatarTelefoneMask } from '../utils/formatters';

export function PerfilPage() {
  const { perfil, recarregarPerfil } = useAuth();
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [descricao, setDescricao] = useState('');
  const [fotoUrl, setFotoUrl] = useState('');
  const [categorias, setCategorias] = useState<CategoriaServico[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!perfil) return;
    setNome(perfil.nome);
    setTelefone(perfil.telefone);
    setDescricao(perfil.descricao);
    setFotoUrl(perfil.fotoUrl);
    setCategorias(perfil.categorias || []);

    if (perfil.tipo === 'PRESTADOR') {
      return observarAvaliacoesPrestador(perfil.id, setAvaliacoes);
    }
  }, [perfil]);

  if (!perfil) return null;

  const toggleCategoria = (cat: CategoriaServico) => {
    setCategorias((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    setFeedback('');
    setSalvando(true);
    try {
      await atualizarPerfilUsuario({
        uid: perfil.id,
        nome,
        telefone,
        descricao,
        fotoUrl,
        categorias: perfil.tipo === 'PRESTADOR' ? categorias : [],
      });
      await recarregarPerfil();
      setFeedback('Perfil atualizado com sucesso na nuvem.');
    } catch (err) {
      setErro(extrairMensagemErro(err));
    } finally {
      setSalvando(false);
    }
  };

  const mediaCalculada =
    avaliacoes.length > 0
      ? avaliacoes.reduce((acc, a) => acc + a.nota, 0) / avaliacoes.length
      : perfil.mediaAvaliacoes;

  return (
    <AppShell
      titulo="Meu Perfil"
      subtitulo="Edite seus dados autorizados. Informações protegidas como tipo de conta e avaliações não podem ser alteradas manualmente."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Resumo protegido */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-4">
              {fotoUrl ? (
                <img
                  src={fotoUrl}
                  alt={perfil.nome}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-full object-cover border border-slate-200"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center shrink-0">
                  <User className="w-6 h-6" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-base font-bold text-slate-900 truncate">{perfil.nome}</p>
                <p className="text-xs font-semibold text-blue-700">{perfil.tipo}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2.5 text-sm">
              <div>
                <p className="text-xs text-slate-500">E-mail (protegido)</p>
                <p className="font-medium text-slate-800 break-all">{perfil.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Data de cadastro</p>
                <p className="font-medium text-slate-800 tabular-nums">
                  {formatarDataBR(perfil.criadoEm)}
                </p>
              </div>
              {perfil.tipo === 'PRESTADOR' && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div>
                    <p className="text-xs text-slate-500">Média</p>
                    <p className="font-bold text-[#0B1F3A] tabular-nums inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      {mediaCalculada > 0 ? mediaCalculada.toFixed(1) : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Concluídos</p>
                    <p className="font-bold text-[#0B1F3A] tabular-nums">
                      {perfil.totalConcluidos}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Formulário editável */}
        <section className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-4">Dados cadastrais</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pf-nome" className="block text-sm font-medium text-slate-700 mb-1">
                    Nome completo
                  </label>
                  <input
                    id="pf-nome"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label htmlFor="pf-tel" className="block text-sm font-medium text-slate-700 mb-1">
                    Telefone
                  </label>
                  <input
                    id="pf-tel"
                    type="tel"
                    required
                    value={telefone}
                    onChange={(e) => setTelefone(formatarTelefoneMask(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pf-foto" className="block text-sm font-medium text-slate-700 mb-1">
                  URL da foto de perfil (opcional)
                </label>
                <input
                  id="pf-foto"
                  type="url"
                  value={fotoUrl}
                  onChange={(e) => setFotoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="pf-desc" className="block text-sm font-medium text-slate-700 mb-1">
                  {perfil.tipo === 'PRESTADOR' ? 'Descrição profissional' : 'Apresentação'}
                </label>
                <textarea
                  id="pf-desc"
                  rows={3}
                  maxLength={1000}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Fale brevemente sobre sua experiência ou preferências de atendimento."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {perfil.tipo === 'PRESTADOR' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Categorias de serviço oferecidas
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
              )}

              {feedback && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
                  {feedback}
                </div>
              )}
              {erro && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                >
                  {erro}
                </div>
              )}

              <button
                type="submit"
                disabled={salvando}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-60"
              >
                {salvando ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
