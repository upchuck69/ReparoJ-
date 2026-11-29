import { Plus, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { StatusLabel } from '../components/StatusLabel';
import { useAuth } from '../contexts/AuthContext';
import { extrairMensagemErro } from '../lib/firebase';
import {
  criarChamado,
  observarChamadosCliente,
  observarChamadosDisponiveis,
  observarChamadosPrestador,
  observarPropostasPrestador,
} from '../services/firestoreService';
import {
  BAIRROS_SOROCABA,
  CATEGORIAS_SERVICO,
  type CategoriaServico,
  type Chamado,
  type Proposta,
  type StatusChamado,
} from '../types/reparo';
import { formatarDataBR, formatarMoeda, LABEL_STATUS_PROPOSTA } from '../utils/formatters';

export function ChamadosPage() {
  const { firebaseUser, perfil } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [chamadosCliente, setChamadosCliente] = useState<Chamado[]>([]);
  const [chamadosDisponiveis, setChamadosDisponiveis] = useState<Chamado[]>([]);
  const [chamadosPrestador, setChamadosPrestador] = useState<Chamado[]>([]);
  const [propostasPrestador, setPropostasPrestador] = useState<Proposta[]>([]);
  const [carregando, setCarregando] = useState(true);

  const [busca, setBusca] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState<string>(
    searchParams.get('categoria') || 'TODAS'
  );
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS');
  const [abaPrestador, setAbaPrestador] = useState<'disponiveis' | 'propostas' | 'servicos'>(
    'disponiveis'
  );

  // Formulário de criação de chamado (Cliente)
  const [modalNovoAberto, setModalNovoAberto] = useState(searchParams.get('novo') === '1');
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoria, setCategoria] = useState<CategoriaServico>('Elétrica');
  const [localidade, setLocalidade] = useState('Sorocaba - SP');
  const [bairro, setBairro] = useState<string>(BAIRROS_SOROCABA[0]);
  const [valorEstimado, setValorEstimado] = useState('');
  const [erroForm, setErroForm] = useState('');
  const [criando, setCriando] = useState(false);

  useEffect(() => {
    if (searchParams.get('novo') === '1' && perfil?.tipo === 'CLIENTE') {
      setModalNovoAberto(true);
    }
  }, [searchParams, perfil?.tipo]);

  useEffect(() => {
    if (!perfil) return;
    setCarregando(true);

    if (perfil.tipo === 'CLIENTE') {
      const unsub = observarChamadosCliente(perfil.id, (lista) => {
        setChamadosCliente(lista);
        setCarregando(false);
      });
      return () => unsub();
    } else {
      let ok1 = false;
      let ok2 = false;
      let ok3 = false;
      const done = () => {
        if (ok1 && ok2 && ok3) setCarregando(false);
      };

      const unsub1 = observarChamadosDisponiveis((lista) => {
        setChamadosDisponiveis(lista);
        ok1 = true;
        done();
      });
      const unsub2 = observarChamadosPrestador(perfil.id, (lista) => {
        setChamadosPrestador(lista);
        ok2 = true;
        done();
      });
      const unsub3 = observarPropostasPrestador(perfil.id, (lista) => {
        setPropostasPrestador(lista);
        ok3 = true;
        done();
      });
      return () => {
        unsub1();
        unsub2();
        unsub3();
      };
    }
  }, [perfil]);

  const propostasPorChamado = useMemo(() => {
    const map = new Map<string, Proposta>();
    for (const p of propostasPrestador) {
      map.set(p.chamadoId, p);
    }
    return map;
  }, [propostasPrestador]);

  const listaBaseChamados = useMemo(() => {
    if (!perfil) return [];
    if (perfil.tipo === 'CLIENTE') return chamadosCliente;
    if (abaPrestador === 'disponiveis') {
      return chamadosDisponiveis.filter((c) => c.clienteId !== perfil.id);
    }
    return chamadosPrestador;
  }, [perfil, abaPrestador, chamadosCliente, chamadosDisponiveis, chamadosPrestador]);

  const chamadosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return listaBaseChamados.filter((c) => {
      if (termo && !c.titulo.toLowerCase().includes(termo)) return false;
      if (filtroCategoria !== 'TODAS' && c.categoria !== filtroCategoria) return false;
      if (filtroStatus !== 'TODOS' && c.status !== filtroStatus) return false;
      return true;
    });
  }, [listaBaseChamados, busca, filtroCategoria, filtroStatus]);

  if (!perfil) return null;

  const fecharModalNovo = () => {
    setModalNovoAberto(false);
    setErroForm('');
    if (searchParams.has('novo')) {
      const next = new URLSearchParams(searchParams);
      next.delete('novo');
      setSearchParams(next, { replace: true });
    }
  };

  const handleCriarChamado = async (e: FormEvent) => {
    e.preventDefault();
    setErroForm('');

    if (!firebaseUser?.emailVerified) {
      setErroForm('Confirme seu e-mail para publicar um chamado no banco de dados.');
      return;
    }

    setCriando(true);
    try {
      const valorNum = valorEstimado.trim() ? Number(valorEstimado.replace(',', '.')) : null;
      await criarChamado({
        clienteId: perfil.id,
        clienteNome: perfil.nome,
        titulo,
        descricao,
        categoria,
        localidade,
        bairro,
        valorEstimado: valorNum,
      });
      setTitulo('');
      setDescricao('');
      setValorEstimado('');
      fecharModalNovo();
    } catch (err) {
      setErroForm(extrairMensagemErro(err));
    } finally {
      setCriando(false);
    }
  };

  const statusOptions: StatusChamado[] =
    perfil.tipo === 'CLIENTE' || abaPrestador === 'servicos'
      ? ['ABERTO', 'EM_NEGOCIACAO', 'CONTRATADO', 'EM_ANDAMENTO', 'CONCLUIDO', 'CANCELADO']
      : ['ABERTO', 'EM_NEGOCIACAO'];

  return (
    <AppShell
      titulo={perfil.tipo === 'CLIENTE' ? 'Meus Chamados' : 'Central de Chamados'}
      subtitulo={
        perfil.tipo === 'CLIENTE'
          ? 'Publique novas solicitações, edite informações e analise propostas recebidas.'
          : 'Encontre chamados disponíveis em Sorocaba, acompanhe propostas enviadas e serviços aceitos.'
      }
      acaoTopo={
        perfil.tipo === 'CLIENTE' ? (
          <button
            type="button"
            onClick={() => setModalNovoAberto(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Criar chamado
          </button>
        ) : undefined
      }
    >
      {perfil.tipo === 'PRESTADOR' && (
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg mb-6 w-fit max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              setAbaPrestador('disponiveis');
              setFiltroStatus('TODOS');
            }}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              abaPrestador === 'disponiveis'
                ? 'bg-white text-[#0B1F3A] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Disponíveis ({chamadosDisponiveis.length})
          </button>
          <button
            type="button"
            onClick={() => setAbaPrestador('propostas')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              abaPrestador === 'propostas'
                ? 'bg-white text-[#0B1F3A] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Minhas propostas ({propostasPrestador.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setAbaPrestador('servicos');
              setFiltroStatus('TODOS');
            }}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              abaPrestador === 'servicos'
                ? 'bg-white text-[#0B1F3A] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Serviços aceitos ({chamadosPrestador.length})
          </button>
        </div>
      )}

      {perfil.tipo === 'PRESTADOR' && abaPrestador === 'propostas' ? (
        <div className="space-y-4">
          {propostasPrestador.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm text-slate-600">
                Você ainda não enviou propostas. Acesse a aba Disponíveis para começar.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {propostasPrestador.map((prop) => {
                const podeAcessarChamado =
                  prop.status === 'PENDENTE' || prop.status === 'ACEITA';
                const cardBody = (
                  <>
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-bold text-slate-900">{prop.chamadoTitulo}</h3>
                        <span
                          className={`text-xs font-semibold shrink-0 ${
                            LABEL_STATUS_PROPOSTA[prop.status].corTexto
                          }`}
                        >
                          {LABEL_STATUS_PROPOSTA[prop.status].texto}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mt-2 line-clamp-2">{prop.descricao}</p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>
                        Prazo: {prop.prazo} · Enviada em {formatarDataBR(prop.criadoEm)}
                      </span>
                      <span className="text-sm font-bold text-[#0B1F3A] tabular-nums">
                        {formatarMoeda(prop.valor)}
                      </span>
                    </div>
                  </>
                );

                return podeAcessarChamado ? (
                  <Link
                    key={prop.id}
                    to={`/chamados/${prop.chamadoId}`}
                    className="bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4"
                  >
                    {cardBody}
                  </Link>
                ) : (
                  <div
                    key={prop.id}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 opacity-80"
                  >
                    {cardBody}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Barra de pesquisa e filtros */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Pesquisar chamado por título..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div className="md:col-span-4">
              <select
                aria-label="Filtrar por categoria"
                value={filtroCategoria}
                onChange={(e) => setFiltroCategoria(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="TODAS">Todas as categorias</option>
                {CATEGORIAS_SERVICO.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filtrar por status"
                value={filtroStatus}
                onChange={(e) => setFiltroStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="TODOS">Todos os status</option>
                {statusOptions.map((st) => (
                  <option key={st} value={st}>
                    {st.replace('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {carregando ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-xl p-5 h-36 animate-pulse"
                />
              ))}
            </div>
          ) : chamadosFiltrados.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <p className="text-base font-semibold text-slate-900">
                Nenhum chamado encontrado com os filtros atuais
              </p>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                {perfil.tipo === 'CLIENTE'
                  ? 'Publique um novo chamado informando o serviço desejado para começar a receber propostas.'
                  : 'Ajuste os filtros de categoria ou título para visualizar outras solicitações.'}
              </p>
              {perfil.tipo === 'CLIENTE' && (
                <button
                  type="button"
                  onClick={() => setModalNovoAberto(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Publicar primeiro chamado
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {chamadosFiltrados.map((ch) => {
                const minhaProposta = propostasPorChamado.get(ch.id);
                return (
                  <Link
                    key={ch.id}
                    to={`/chamados/${ch.id}`}
                    className="bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-bold text-slate-900 leading-snug">
                          {ch.titulo}
                        </h3>
                        <StatusLabel status={ch.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-1.5">
                        {ch.categoria} · {ch.bairro}, {ch.localidade} ·{' '}
                        {formatarDataBR(ch.criadoEm)}
                      </p>
                      <p className="text-sm text-slate-600 mt-3 line-clamp-2 leading-relaxed">
                        {ch.descricao}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                      <span className="font-medium text-slate-600">
                        {perfil.tipo === 'PRESTADOR' && minhaProposta
                          ? `Sua proposta: ${LABEL_STATUS_PROPOSTA[minhaProposta.status].texto}`
                          : ch.prestadorContratadoNome
                            ? `Profissional: ${ch.prestadorContratadoNome}`
                            : `Solicitante: ${ch.clienteNome}`}
                      </span>
                      <span className="text-sm font-bold text-[#0B1F3A] tabular-nums">
                        {ch.valorContratado
                          ? formatarMoeda(ch.valorContratado)
                          : formatarMoeda(ch.valorEstimado)}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Modal Criar Chamado */}
      {modalNovoAberto && perfil.tipo === 'CLIENTE' && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-novo-chamado"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 shadow-xl my-8">
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 id="modal-novo-chamado" className="text-xl font-bold text-[#0B1F3A]">
                Publicar novo chamado
              </h2>
              <button
                type="button"
                onClick={fecharModalNovo}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                aria-label="Fechar formulário"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCriarChamado} className="space-y-4">
              <div>
                <label htmlFor="ch-titulo" className="block text-sm font-medium text-slate-700 mb-1">
                  Título do serviço *
                </label>
                <input
                  id="ch-titulo"
                  type="text"
                  required
                  minLength={5}
                  maxLength={120}
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex: Instalação de ventilador de teto e 2 tomadas"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ch-cat" className="block text-sm font-medium text-slate-700 mb-1">
                    Categoria *
                  </label>
                  <select
                    id="ch-cat"
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value as CategoriaServico)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    {CATEGORIAS_SERVICO.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ch-valor" className="block text-sm font-medium text-slate-700 mb-1">
                    Valor estimado (R$ opcional)
                  </label>
                  <input
                    id="ch-valor"
                    type="number"
                    min="0"
                    step="0.01"
                    value={valorEstimado}
                    onChange={(e) => setValorEstimado(e.target.value)}
                    placeholder="Ex: 250,00"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ch-loc" className="block text-sm font-medium text-slate-700 mb-1">
                    Localidade *
                  </label>
                  <input
                    id="ch-loc"
                    type="text"
                    required
                    value={localidade}
                    onChange={(e) => setLocalidade(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>

                <div>
                  <label htmlFor="ch-bairro" className="block text-sm font-medium text-slate-700 mb-1">
                    Bairro *
                  </label>
                  <select
                    id="ch-bairro"
                    value={bairro}
                    onChange={(e) => setBairro(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    {BAIRROS_SOROCABA.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ch-desc" className="block text-sm font-medium text-slate-700 mb-1">
                  Descrição detalhada *
                </label>
                <textarea
                  id="ch-desc"
                  required
                  minLength={15}
                  maxLength={2000}
                  rows={4}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Explique o problema, acesso ao local, urgência e detalhes relevantes."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              {erroForm && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                >
                  {erroForm}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={fecharModalNovo}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={criando}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {criando ? 'Publicando...' : 'Publicar chamado'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
