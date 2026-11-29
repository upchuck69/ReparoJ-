import { ArrowLeft, Check, Edit3, Phone, Play, Star, XCircle } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { ConfirmModal } from '../components/ConfirmModal';
import { StatusLabel } from '../components/StatusLabel';
import { useAuth } from '../contexts/AuthContext';
import { extrairMensagemErro } from '../lib/firebase';
import {
  aceitarProposta,
  buscarUsuarioPublico,
  cancelarChamado,
  cancelarPropostaPendente,
  compartilharContatoPrestador,
  concluirServico,
  editarChamado,
  enviarAvaliacao,
  enviarProposta,
  iniciarServico,
  observarChamadoPorId,
  observarContatosChamado,
  observarPropostasCliente,
  observarPropostasPrestador,
  rejeitarProposta,
} from '../services/firestoreService';
import {
  BAIRROS_SOROCABA,
  CATEGORIAS_SERVICO,
  type CategoriaServico,
  type Chamado,
  type ChamadoContato,
  type Proposta,
  type UsuarioPublico,
} from '../types/reparo';
import {
  formatarDataBR,
  formatarDataHoraBR,
  formatarMoeda,
  LABEL_STATUS_PROPOSTA,
} from '../utils/formatters';

export function ChamadoDetalhePage() {
  const { id } = useParams<{ id: string }>();
  const { firebaseUser, perfil } = useAuth();

  const [chamado, setChamado] = useState<Chamado | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [propostas, setPropostas] = useState<Proposta[]>([]);
  const [perfisPrestadores, setPerfisPrestadores] = useState<Record<string, UsuarioPublico>>({});
  const [contatos, setContatos] = useState<ChamadoContato[]>([]);

  // Edição do chamado (Cliente)
  const [editando, setEditando] = useState(false);
  const [editTitulo, setEditTitulo] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategoria, setEditCategoria] = useState<CategoriaServico>('Elétrica');
  const [editLocalidade, setEditLocalidade] = useState('Sorocaba - SP');
  const [editBairro, setEditBairro] = useState('');
  const [editValor, setEditValor] = useState('');

  // Envio de proposta (Prestador)
  const [propValor, setPropValor] = useState('');
  const [propPrazo, setPropPrazo] = useState('');
  const [propDesc, setPropDesc] = useState('');

  // Avaliação (Cliente)
  const [nota, setNota] = useState(5);
  const [comentario, setComentario] = useState('');

  // Feedback e modais
  const [feedback, setFeedback] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [confirmAcao, setConfirmAcao] = useState<{
    tipo: 'cancelar_chamado' | 'aceitar' | 'rejeitar' | 'iniciar' | 'concluir' | 'cancelar_prop';
    proposta?: Proposta;
  } | null>(null);

  useEffect(() => {
    if (!id) return;
    setCarregando(true);
    const unsub = observarChamadoPorId(id, (docData) => {
      setChamado(docData);
      setCarregando(false);
      if (docData) {
        setEditTitulo(docData.titulo);
        setEditDesc(docData.descricao);
        setEditCategoria(docData.categoria);
        setEditLocalidade(docData.localidade);
        setEditBairro(docData.bairro);
        setEditValor(docData.valorEstimado !== null ? String(docData.valorEstimado) : '');
      }
    });
    return () => unsub();
  }, [id]);

  useEffect(() => {
    if (!perfil || !id) return;
    if (perfil.tipo === 'CLIENTE') {
      return observarPropostasCliente(perfil.id, (lista) => {
        setPropostas(lista.filter((p) => p.chamadoId === id));
      });
    } else {
      return observarPropostasPrestador(perfil.id, (lista) => {
        setPropostas(lista.filter((p) => p.chamadoId === id));
      });
    }
  }, [perfil, id]);

  useEffect(() => {
    if (propostas.length === 0) return;
    const missing = propostas
      .map((p) => p.prestadorId)
      .filter((uid) => !perfisPrestadores[uid]);
    if (missing.length === 0) return;

    void Promise.all(missing.map((uid) => buscarUsuarioPublico(uid))).then((res) => {
      setPerfisPrestadores((prev) => {
        const next = { ...prev };
        res.forEach((pub) => {
          if (pub) next[pub.id] = pub;
        });
        return next;
      });
    });
  }, [propostas, perfisPrestadores]);

  useEffect(() => {
    if (!chamado || !perfil) return;
    const envolvido =
      chamado.clienteId === perfil.id || chamado.prestadorContratadoId === perfil.id;
    const contratadoOuPosterior =
      chamado.status === 'CONTRATADO' ||
      chamado.status === 'EM_ANDAMENTO' ||
      chamado.status === 'CONCLUIDO';
    if (!envolvido || !contratadoOuPosterior) return;

    return observarContatosChamado(chamado.id, setContatos);
  }, [chamado, perfil]);

  if (!perfil) return null;

  if (carregando) {
    return (
      <AppShell titulo="Carregando chamado...">
        <div className="bg-white border border-slate-200 rounded-xl p-8 animate-pulse h-64" />
      </AppShell>
    );
  }

  if (!chamado) {
    return (
      <AppShell titulo="Chamado não encontrado">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <p className="text-sm text-slate-600">
            Este chamado não existe ou você não possui permissão para visualizá-lo.
          </p>
          <Link
            to="/chamados"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar aos chamados
          </Link>
        </div>
      </AppShell>
    );
  }

  const ehClienteDono = perfil.tipo === 'CLIENTE' && chamado.clienteId === perfil.id;
  const ehPrestador = perfil.tipo === 'PRESTADOR';
  const ehPrestadorContratado = ehPrestador && chamado.prestadorContratadoId === perfil.id;
  const podeEditarOuCancelar =
    ehClienteDono && (chamado.status === 'ABERTO' || chamado.status === 'EM_NEGOCIACAO');
  const minhaProposta = ehPrestador
    ? propostas.find((p) => p.prestadorId === perfil.id)
    : undefined;
  const podeEnviarProposta =
    ehPrestador &&
    !ehClienteDono &&
    (chamado.status === 'ABERTO' || chamado.status === 'EM_NEGOCIACAO') &&
    !minhaProposta;

  const verificarEmail = () => {
    if (!firebaseUser?.emailVerified) {
      setErro('Confirme seu e-mail no aviso no topo da página antes de realizar esta operação.');
      return false;
    }
    return true;
  };

  const handleSalvarEdicao = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    setFeedback('');
    if (!verificarEmail()) return;

    setOcupado(true);
    try {
      const valorNum = editValor.trim() ? Number(editValor.replace(',', '.')) : null;
      await editarChamado({
        chamadoId: chamado.id,
        titulo: editTitulo,
        descricao: editDesc,
        categoria: editCategoria,
        localidade: editLocalidade,
        bairro: editBairro,
        valorEstimado: valorNum,
      });
      setEditando(false);
      setFeedback('Chamado atualizado com sucesso.');
    } catch (err) {
      setErro(extrairMensagemErro(err));
    } finally {
      setOcupado(false);
    }
  };

  const handleEnviarProposta = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    setFeedback('');
    if (!verificarEmail()) return;

    setOcupado(true);
    try {
      await enviarProposta({
        chamado,
        prestadorId: perfil.id,
        prestadorNome: perfil.nome,
        valor: Number(propValor.replace(',', '.')),
        prazo: propPrazo,
        descricao: propDesc,
      });
      setPropValor('');
      setPropPrazo('');
      setPropDesc('');
      setFeedback('Proposta enviada com sucesso ao cliente!');
    } catch (err) {
      setErro(extrairMensagemErro(err));
    } finally {
      setOcupado(false);
    }
  };

  const handleAvaliar = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    setFeedback('');
    if (!verificarEmail()) return;

    setOcupado(true);
    try {
      await enviarAvaliacao({
        chamado,
        cliente: perfil,
        nota,
        comentario,
      });
      setFeedback('Avaliação registrada! Obrigado por contribuir com a reputação do profissional.');
    } catch (err) {
      setErro(extrairMensagemErro(err));
    } finally {
      setOcupado(false);
    }
  };

  const executarConfirmacao = async () => {
    if (!confirmAcao) return;
    setErro('');
    setFeedback('');
    if (!verificarEmail()) {
      setConfirmAcao(null);
      return;
    }

    setOcupado(true);
    try {
      if (confirmAcao.tipo === 'cancelar_chamado') {
        await cancelarChamado(chamado, perfil.nome);
        setFeedback('Chamado cancelado.');
      } else if (confirmAcao.tipo === 'aceitar' && confirmAcao.proposta) {
        await aceitarProposta({
          chamado,
          propostaAceita: confirmAcao.proposta,
          cliente: perfil,
        });
        setFeedback('Proposta aceita e profissional contratado!');
      } else if (confirmAcao.tipo === 'rejeitar' && confirmAcao.proposta) {
        await rejeitarProposta(confirmAcao.proposta.id);
        setFeedback('Proposta rejeitada.');
      } else if (confirmAcao.tipo === 'cancelar_prop' && confirmAcao.proposta) {
        await cancelarPropostaPendente(confirmAcao.proposta.id);
        setFeedback('Sua proposta foi cancelada.');
      } else if (confirmAcao.tipo === 'iniciar') {
        await iniciarServico(chamado, perfil);
        setFeedback('Serviço marcado como Em andamento.');
      } else if (confirmAcao.tipo === 'concluir') {
        await concluirServico(chamado, perfil);
        setFeedback('Conclusão confirmada! Agora você pode avaliar o prestador.');
      }
    } catch (err) {
      setErro(extrairMensagemErro(err));
    } finally {
      setOcupado(false);
      setConfirmAcao(null);
    }
  };

  const contatoOutro = contatos.find((c) => c.userId !== perfil.id);
  const meuContatoCompartilhado = contatos.some((c) => c.userId === perfil.id);

  return (
    <AppShell
      titulo={chamado.titulo}
      subtitulo={`${chamado.categoria} · ${chamado.bairro}, ${chamado.localidade} · Publicado em ${formatarDataBR(
        chamado.criadoEm
      )}`}
      acaoTopo={
        <Link
          to="/chamados"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </Link>
      }
    >
      {feedback && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 font-medium">
          {feedback}
        </div>
      )}
      {erro && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 font-medium"
        >
          {erro}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Coluna principal */}
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-4">
                <StatusLabel status={chamado.status} />
                <span className="text-xs text-slate-500">
                  Solicitante: <strong className="text-slate-800">{chamado.clienteNome}</strong>
                </span>
              </div>

              <div className="text-sm font-bold text-[#0B1F3A] tabular-nums">
                {chamado.valorContratado
                  ? `Valor contratado: ${formatarMoeda(chamado.valorContratado)}`
                  : `Estimativa: ${formatarMoeda(chamado.valorEstimado)}`}
              </div>
            </div>

            {editando ? (
              <form onSubmit={handleSalvarEdicao} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Título</label>
                  <input
                    type="text"
                    required
                    minLength={5}
                    maxLength={120}
                    value={editTitulo}
                    onChange={(e) => setEditTitulo(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Categoria
                    </label>
                    <select
                      value={editCategoria}
                      onChange={(e) => setEditCategoria(e.target.value as CategoriaServico)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {CATEGORIAS_SERVICO.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Bairro</label>
                    <select
                      value={editBairro}
                      onChange={(e) => setEditBairro(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {BAIRROS_SOROCABA.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Valor estimado (R$)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={editValor}
                      onChange={(e) => setEditValor(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Descrição detalhada
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={15}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditando(false)}
                    className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={ocupado}
                    className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                  >
                    Salvar alterações
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-500 mb-1.5">
                    Descrição da solicitação
                  </h2>
                  <p className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line">
                    {chamado.descricao}
                  </p>
                </div>

                {chamado.prestadorContratadoNome && (
                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">Profissional contratado</p>
                      <p className="text-sm font-bold text-[#0B1F3A]">
                        {chamado.prestadorContratadoNome}
                      </p>
                    </div>
                    {contatoOutro && (
                      <div className="flex items-center gap-2 text-sm font-semibold text-blue-800 tabular-nums">
                        <Phone className="w-4 h-4" />
                        <span>
                          {contatoOutro.nome}: {contatoOutro.telefone}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Botões de ação conforme perfil e estado */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {podeEditarOuCancelar && (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditando(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Editar chamado
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAcao({ tipo: 'cancelar_chamado' })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancelar chamado
                      </button>
                    </>
                  )}

                  {ehPrestadorContratado && chamado.status === 'CONTRATADO' && (
                    <button
                      type="button"
                      onClick={() => setConfirmAcao({ tipo: 'iniciar' })}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      Iniciar serviço
                    </button>
                  )}

                  {ehPrestadorContratado &&
                    !meuContatoCompartilhado &&
                    chamado.status === 'CONTRATADO' && (
                      <button
                        type="button"
                        onClick={() => void compartilharContatoPrestador(chamado.id, perfil)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-lg cursor-pointer"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Compartilhar meu telefone
                      </button>
                    )}

                  {ehClienteDono && chamado.status === 'EM_ANDAMENTO' && (
                    <button
                      type="button"
                      onClick={() => setConfirmAcao({ tipo: 'concluir' })}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      Confirmar conclusão do serviço
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Seção de Propostas para Cliente */}
          {ehClienteDono && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-bold text-[#0B1F3A]">
                  Propostas recebidas ({propostas.length})
                </h2>
              </div>

              {propostas.length === 0 ? (
                <p className="text-sm text-slate-600 py-4">
                  Aguardando prestadores enviarem propostas para este chamado.
                </p>
              ) : (
                <div className="space-y-4">
                  {propostas.map((prop) => {
                    const pub = perfisPrestadores[prop.prestadorId];
                    const podeDecidir =
                      prop.status === 'PENDENTE' &&
                      (chamado.status === 'ABERTO' || chamado.status === 'EM_NEGOCIACAO');

                    return (
                      <div
                        key={prop.id}
                        className="p-4 rounded-xl border border-slate-200 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <p className="text-base font-bold text-slate-900">
                              {prop.prestadorNome}
                            </p>
                            <p className="text-xs text-slate-500 tabular-nums">
                              {pub && pub.totalAvaliacoes > 0
                                ? `Nota ${pub.mediaAvaliacoes.toFixed(1)}/5 (${pub.totalAvaliacoes} avaliações) · ${pub.totalConcluidos} concluídos`
                                : `${pub?.totalConcluidos ?? 0} serviços concluídos`}
                              {' · '}Prazo: {prop.prazo} · Enviada em {formatarDataBR(prop.criadoEm)}
                            </p>
                          </div>

                          <div className="sm:text-right">
                            <p className="text-lg font-extrabold text-[#0B1F3A] tabular-nums">
                              {formatarMoeda(prop.valor)}
                            </p>
                            <p
                              className={`text-xs font-semibold ${
                                LABEL_STATUS_PROPOSTA[prop.status].corTexto
                              }`}
                            >
                              {LABEL_STATUS_PROPOSTA[prop.status].texto}
                            </p>
                          </div>
                        </div>

                        <p className="text-sm text-slate-700 leading-relaxed">{prop.descricao}</p>

                        {podeDecidir && (
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                            <button
                              type="button"
                              onClick={() => setConfirmAcao({ tipo: 'aceitar', proposta: prop })}
                              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                            >
                              Aceitar e contratar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmAcao({ tipo: 'rejeitar', proposta: prop })}
                              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                            >
                              Rejeitar
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Formulário de Proposta (Prestador) */}
          {podeEnviarProposta && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0B1F3A]">Enviar proposta</h2>
              <form onSubmit={handleEnviarProposta} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="prop-valor"
                      className="block text-sm font-medium text-slate-700 mb-1"
                    >
                      Valor cobrado (R$) *
                    </label>
                    <input
                      id="prop-valor"
                      type="number"
                      required
                      min="1"
                      step="0.01"
                      value={propValor}
                      onChange={(e) => setPropValor(e.target.value)}
                      placeholder="Ex: 220,00"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prop-prazo"
                      className="block text-sm font-medium text-slate-700 mb-1"
                    >
                      Prazo estimado *
                    </label>
                    <input
                      id="prop-prazo"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={propPrazo}
                      onChange={(e) => setPropPrazo(e.target.value)}
                      placeholder="Ex: 1 dia útil ou hoje à tarde"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="prop-desc"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Descrição do serviço incluído *
                  </label>
                  <textarea
                    id="prop-desc"
                    required
                    minLength={10}
                    maxLength={1500}
                    rows={3}
                    value={propDesc}
                    onChange={(e) => setPropDesc(e.target.value)}
                    placeholder="Explique o que está incluso no orçamento, ferramentas ou garantia."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  disabled={ocupado}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {ocupado ? 'Enviando proposta...' : 'Enviar proposta ao cliente'}
                </button>
              </form>
            </section>
          )}

          {/* Proposta já enviada pelo prestador */}
          {ehPrestador && minhaProposta && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#0B1F3A]">Sua proposta enviada</h2>
                <span
                  className={`text-xs font-bold ${
                    LABEL_STATUS_PROPOSTA[minhaProposta.status].corTexto
                  }`}
                >
                  {LABEL_STATUS_PROPOSTA[minhaProposta.status].texto}
                </span>
              </div>
              <p className="text-sm text-slate-700">{minhaProposta.descricao}</p>
              <p className="text-xs text-slate-500 tabular-nums">
                Valor: <strong>{formatarMoeda(minhaProposta.valor)}</strong> · Prazo:{' '}
                {minhaProposta.prazo} · Enviada em {formatarDataBR(minhaProposta.criadoEm)}
              </p>
              {minhaProposta.status === 'PENDENTE' && (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAcao({ tipo: 'cancelar_prop', proposta: minhaProposta })
                  }
                  className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                >
                  Retirar proposta pendente
                </button>
              )}
            </section>
          )}

          {/* Avaliação pós-conclusão (Cliente) */}
          {ehClienteDono && chamado.status === 'CONCLUIDO' && !chamado.avaliado && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0B1F3A]">Avaliar profissional</h2>
              <p className="text-sm text-slate-600">
                Como foi o atendimento de <strong>{chamado.prestadorContratadoNome}</strong>?
              </p>

              <form onSubmit={handleAvaliar} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Nota (1 a 5 estrelas)
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setNota(n)}
                        className="p-2 rounded-lg border border-slate-200 hover:border-amber-400 cursor-pointer"
                        aria-label={`${n} estrelas`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            n <= nota ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-sm font-bold text-slate-800 tabular-nums">
                      {nota}/5
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="av-coment"
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    Comentário (opcional)
                  </label>
                  <textarea
                    id="av-coment"
                    rows={3}
                    maxLength={800}
                    value={comentario}
                    onChange={(e) => setComentario(e.target.value)}
                    placeholder="Conte sobre pontualidade, limpeza e qualidade do reparo."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  disabled={ocupado}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {ocupado ? 'Registrando...' : 'Enviar avaliação'}
                </button>
              </form>
            </section>
          )}

          {chamado.avaliado && (
            <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-700">
              Este serviço já recebeu avaliação definitiva.
            </div>
          )}
        </div>

        {/* Coluna lateral: Histórico de status */}
        <aside className="lg:col-span-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0B1F3A]">Histórico do atendimento</h2>
            <ol className="space-y-4">
              {chamado.historico.map((item, idx) => (
                <li key={`${item.status}-${idx}`} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <StatusLabel status={item.status} />
                    <span className="text-xs text-slate-500 tabular-nums">
                      {formatarDataHoraBR(item.em)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{item.observacao}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Por: {item.alteradoPorNome}</p>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>

      <ConfirmModal
        aberto={Boolean(confirmAcao)}
        titulo={
          confirmAcao?.tipo === 'aceitar'
            ? 'Confirmar contratação'
            : confirmAcao?.tipo === 'cancelar_chamado'
              ? 'Cancelar chamado'
              : confirmAcao?.tipo === 'rejeitar'
                ? 'Rejeitar proposta'
                : confirmAcao?.tipo === 'iniciar'
                  ? 'Iniciar execução'
                  : confirmAcao?.tipo === 'concluir'
                    ? 'Confirmar conclusão'
                    : 'Retirar proposta'
        }
        descricao={
          confirmAcao?.tipo === 'aceitar' && confirmAcao.proposta
            ? `Ao aceitar a proposta de ${confirmAcao.proposta.prestadorNome} (${formatarMoeda(
                confirmAcao.proposta.valor
              )}), todas as outras propostas pendentes serão rejeitadas automaticamente.`
            : confirmAcao?.tipo === 'cancelar_chamado'
              ? 'Deseja cancelar este chamado? Ele deixará de receber propostas.'
              : confirmAcao?.tipo === 'rejeitar'
                ? 'Deseja rejeitar esta proposta?'
                : confirmAcao?.tipo === 'iniciar'
                  ? 'Confirmar o início do serviço e compartilhar seu telefone de contato com o cliente?'
                  : confirmAcao?.tipo === 'concluir'
                    ? 'Confirma que o serviço foi finalizado satisfatoriamente? Isso liberará a avaliação do profissional.'
                    : 'Deseja cancelar sua proposta pendente?'
        }
        textoConfirmar={
          confirmAcao?.tipo === 'aceitar'
            ? 'Contratar profissional'
            : confirmAcao?.tipo === 'cancelar_chamado' || confirmAcao?.tipo === 'rejeitar'
              ? 'Confirmar'
              : 'Sim, confirmar'
        }
        variante={
          confirmAcao?.tipo === 'cancelar_chamado' ||
          confirmAcao?.tipo === 'rejeitar' ||
          confirmAcao?.tipo === 'cancelar_prop'
            ? 'perigo'
            : 'primario'
        }
        carregando={ocupado}
        onConfirmar={executarConfirmacao}
        onCancelar={() => setConfirmAcao(null)}
      />
    </AppShell>
  );
}
