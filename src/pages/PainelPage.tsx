import { ArrowRight, Plus, Sparkles, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { StatusLabel } from '../components/StatusLabel';
import { useAuth } from '../contexts/AuthContext';
import { extrairMensagemErro } from '../lib/firebase';
import {
  gerarChamadosDemonstracaoCliente,
  observarAvaliacoesPrestador,
  observarChamadosCliente,
  observarChamadosDisponiveis,
  observarChamadosPrestador,
  observarPropostasCliente,
  observarPropostasPrestador,
} from '../services/firestoreService';
import type { Avaliacao, Chamado, Proposta } from '../types/reparo';
import { formatarDataBR, formatarMoeda, LABEL_STATUS_PROPOSTA } from '../utils/formatters';

export function PainelPage() {
  const { firebaseUser, perfil } = useAuth();
  const navigate = useNavigate();

  const [chamadosCliente, setChamadosCliente] = useState<Chamado[]>([]);
  const [chamadosDisponiveis, setChamadosDisponiveis] = useState<Chamado[]>([]);
  const [chamadosPrestador, setChamadosPrestador] = useState<Chamado[]>([]);
  const [propostasCliente, setPropostasCliente] = useState<Proposta[]>([]);
  const [propostasPrestador, setPropostasPrestador] = useState<Proposta[]>([]);
  const [avaliacoesPrestador, setAvaliacoesPrestador] = useState<Avaliacao[]>([]);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [gerandoDemo, setGerandoDemo] = useState(false);
  const [mensagemDemo, setMensagemDemo] = useState('');
  const [erroDemo, setErroDemo] = useState('');

  useEffect(() => {
    if (!perfil) return;
    setCarregandoDados(true);

    if (perfil.tipo === 'CLIENTE') {
      let okChamados = false;
      let okPropostas = false;
      const done = () => {
        if (okChamados && okPropostas) setCarregandoDados(false);
      };

      const unsub1 = observarChamadosCliente(perfil.id, (lista) => {
        setChamadosCliente(lista);
        okChamados = true;
        done();
      });
      const unsub2 = observarPropostasCliente(perfil.id, (lista) => {
        setPropostasCliente(lista);
        okPropostas = true;
        done();
      });
      return () => {
        unsub1();
        unsub2();
      };
    } else {
      let c1 = false;
      let c2 = false;
      let c3 = false;
      let c4 = false;
      const done = () => {
        if (c1 && c2 && c3 && c4) setCarregandoDados(false);
      };

      const unsub1 = observarChamadosDisponiveis((lista) => {
        setChamadosDisponiveis(lista);
        c1 = true;
        done();
      });
      const unsub2 = observarChamadosPrestador(perfil.id, (lista) => {
        setChamadosPrestador(lista);
        c2 = true;
        done();
      });
      const unsub3 = observarPropostasPrestador(perfil.id, (lista) => {
        setPropostasPrestador(lista);
        c3 = true;
        done();
      });
      const unsub4 = observarAvaliacoesPrestador(perfil.id, (lista) => {
        setAvaliacoesPrestador(lista);
        c4 = true;
        done();
      });
      return () => {
        unsub1();
        unsub2();
        unsub3();
        unsub4();
      };
    }
  }, [perfil]);

  if (!perfil) return null;

  const handleGerarExemplo = async () => {
    setErroDemo('');
    setMensagemDemo('');
    if (!firebaseUser?.emailVerified) {
      setErroDemo('Confirme seu e-mail no aviso acima antes de criar chamados de demonstração.');
      return;
    }
    setGerandoDemo(true);
    try {
      const qtd = await gerarChamadosDemonstracaoCliente(perfil.id, perfil.nome);
      setMensagemDemo(`${qtd} chamados de demonstração em Sorocaba foram criados na sua conta.`);
    } catch (err) {
      setErroDemo(extrairMensagemErro(err));
    } finally {
      setGerandoDemo(false);
    }
  };

  if (perfil.tipo === 'CLIENTE') {
    const abertos = chamadosCliente.filter(
      (c) => c.status === 'ABERTO' || c.status === 'EM_NEGOCIACAO'
    ).length;
    const emAndamento = chamadosCliente.filter(
      (c) => c.status === 'CONTRATADO' || c.status === 'EM_ANDAMENTO'
    ).length;
    const concluidos = chamadosCliente.filter((c) => c.status === 'CONCLUIDO').length;
    const contratacoes = chamadosCliente.filter(
      (c) => c.status === 'CONTRATADO' || c.status === 'EM_ANDAMENTO' || c.status === 'CONCLUIDO'
    );

    return (
      <AppShell
        titulo={`Olá, ${perfil.nome.split(' ')[0]}`}
        subtitulo="Acompanhe seus chamados, compare propostas e confirme serviços concluídos."
        acaoTopo={
          <button
            type="button"
            onClick={() => navigate('/chamados?novo=1')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo chamado
          </button>
        }
      >
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {[
            { label: 'Total de chamados', valor: chamadosCliente.length },
            { label: 'Chamados abertos', valor: abertos },
            { label: 'Em andamento', valor: emAndamento },
            { label: 'Concluídos', valor: concluidos },
            { label: 'Propostas recebidas', valor: propostasCliente.length },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5"
            >
              <p className="text-xs text-slate-500">{item.label}</p>
              <p className="text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">
                {carregandoDados ? '—' : item.valor}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="text-lg font-bold text-slate-900">Propostas recebidas recentes</h2>
              <Link
                to="/chamados"
                className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                Gerenciar chamados
              </Link>
            </div>

            {carregandoDados ? (
              <p className="text-sm text-slate-500 py-6">Carregando propostas...</p>
            ) : propostasCliente.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg">
                <p className="text-sm text-slate-600">
                  Nenhuma proposta recebida até o momento.
                </p>
                <Link
                  to="/chamados?novo=1"
                  className="inline-block mt-3 text-sm font-semibold text-blue-700 hover:underline"
                >
                  Publicar um chamado para receber orçamentos
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {propostasCliente.slice(0, 6).map((prop) => (
                  <Link
                    key={prop.id}
                    to={`/chamados/${prop.chamadoId}`}
                    className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {prop.chamadoTitulo}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {prop.prestadorNome} · Prazo: {prop.prazo} ·{' '}
                        {formatarDataBR(prop.criadoEm)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-[#0B1F3A] tabular-nums">
                        {formatarMoeda(prop.valor)}
                      </p>
                      <p
                        className={`text-xs font-medium ${
                          LABEL_STATUS_PROPOSTA[prop.status].corTexto
                        }`}
                      >
                        {LABEL_STATUS_PROPOSTA[prop.status].texto}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Histórico de contratações</h2>
              {carregandoDados ? (
                <p className="text-sm text-slate-500">Carregando...</p>
              ) : contratacoes.length === 0 ? (
                <p className="text-sm text-slate-600">
                  Quando você aceitar a proposta de um profissional, a contratação aparecerá aqui.
                </p>
              ) : (
                <div className="space-y-3">
                  {contratacoes.slice(0, 5).map((ch) => (
                    <Link
                      key={ch.id}
                      to={`/chamados/${ch.id}`}
                      className="block p-3.5 rounded-lg border border-slate-200 hover:border-blue-300 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {ch.titulo}
                        </span>
                        <StatusLabel status={ch.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-1 tabular-nums">
                        Profissional: {ch.prestadorContratadoNome} ·{' '}
                        {formatarMoeda(ch.valorContratado)}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
                <Sparkles className="w-4 h-4 text-blue-700" />
                <span>Dados de demonstração (opcional)</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Para demonstração escolar em Sorocaba, você pode gerar 4 chamados de exemplo em
                categorias diferentes vinculados à sua conta, sem alterar dados reais existentes.
              </p>
              <button
                type="button"
                disabled={gerandoDemo}
                onClick={handleGerarExemplo}
                className="w-full py-2 px-3.5 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {gerandoDemo ? 'Criando chamados...' : 'Gerar 4 chamados de exemplo'}
              </button>
              {mensagemDemo && <p className="text-xs text-emerald-700 font-medium">{mensagemDemo}</p>}
              {erroDemo && <p className="text-xs text-red-700 font-medium">{erroDemo}</p>}
            </div>
          </section>
        </div>
      </AppShell>
    );
  }

  // PAINEL DO PRESTADOR
  const propostasAceitas = propostasPrestador.filter((p) => p.status === 'ACEITA').length;
  const servicosEmAndamento = chamadosPrestador.filter(
    (c) => c.status === 'CONTRATADO' || c.status === 'EM_ANDAMENTO'
  ).length;
  const servicosConcluidos = chamadosPrestador.filter((c) => c.status === 'CONCLUIDO');
  const mediaAvaliacoes =
    avaliacoesPrestador.length > 0
      ? avaliacoesPrestador.reduce((acc, a) => acc + a.nota, 0) / avaliacoesPrestador.length
      : perfil.mediaAvaliacoes || 0;

  return (
    <AppShell
      titulo={`Painel de ${perfil.nome.split(' ')[0]}`}
      subtitulo="Gerencie propostas enviadas, serviços em andamento e sua reputação."
      acaoTopo={
        <button
          type="button"
          onClick={() => navigate('/chamados')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          Explorar chamados
          <ArrowRight className="w-4 h-4" />
        </button>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-8">
        {[
          { label: 'Chamados disponíveis', valor: chamadosDisponiveis.length },
          { label: 'Propostas enviadas', valor: propostasPrestador.length },
          { label: 'Propostas aceitas', valor: propostasAceitas },
          { label: 'Em andamento', valor: servicosEmAndamento },
          { label: 'Concluídos', valor: servicosConcluidos.length },
          {
            label: 'Média de avaliações',
            valor: mediaAvaliacoes > 0 ? `${mediaAvaliacoes.toFixed(1)} / 5` : 'Sem notas',
          },
        ].map((item) => (
          <div key={item.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">{item.label}</p>
            <p className="text-xl font-bold text-[#0B1F3A] mt-1 tabular-nums">
              {carregandoDados ? '—' : item.valor}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-lg font-bold text-slate-900">Histórico profissional e serviços</h2>
            <Link
              to="/chamados"
              className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
            >
              Ver todos os chamados
            </Link>
          </div>

          {carregandoDados ? (
            <p className="text-sm text-slate-500 py-6">Carregando serviços...</p>
          ) : chamadosPrestador.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg">
              <p className="text-sm text-slate-600">
                Você ainda não possui serviços contratados.
              </p>
              <Link
                to="/chamados"
                className="inline-block mt-3 text-sm font-semibold text-blue-700 hover:underline"
              >
                Enviar proposta em chamados disponíveis
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {chamadosPrestador.map((ch) => (
                <Link
                  key={ch.id}
                  to={`/chamados/${ch.id}`}
                  className="block p-4 rounded-lg border border-slate-200 hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900 truncate">{ch.titulo}</p>
                    <StatusLabel status={ch.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    Cliente: {ch.clienteNome} · {ch.bairro}, {ch.localidade} ·{' '}
                    {formatarMoeda(ch.valorContratado)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-lg font-bold text-slate-900">Avaliações recebidas</h2>
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              {avaliacoesPrestador.length} registro(s)
            </span>
          </div>

          {carregandoDados ? (
            <p className="text-sm text-slate-500 py-4">Carregando avaliações...</p>
          ) : avaliacoesPrestador.length === 0 ? (
            <p className="text-sm text-slate-600 py-4">
              As notas e comentários dos clientes aparecerão aqui após a conclusão dos serviços.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {avaliacoesPrestador.map((av) => (
                <div key={av.id} className="py-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{av.clienteNome}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {av.nota}/5
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {av.chamadoTitulo} · {formatarDataBR(av.criadoEm)}
                  </p>
                  {av.comentario && (
                    <p className="text-sm text-slate-700 leading-relaxed pt-1">{av.comentario}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
