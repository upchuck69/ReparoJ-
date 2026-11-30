import {
  ArrowRight,
  Cpu,
  Droplets,
  Hammer,
  HardHat,
  PaintBucket,
  ShieldCheck,
  Tv,
  Wrench,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { CATEGORIAS_SERVICO, type CategoriaServico } from '../types/reparo';

const ICONE_CATEGORIA: Record<CategoriaServico, typeof Zap> = {
  Elétrica: Zap,
  Hidráulica: Droplets,
  Pintura: PaintBucket,
  'Construção e reformas': HardHat,
  Marcenaria: Hammer,
  Informática: Cpu,
  Eletrodomésticos: Tv,
  'Outros serviços': Wrench,
};

const DESCRICAO_CATEGORIA: Record<CategoriaServico, string> = {
  Elétrica: 'Disjuntores, tomadas, fiação residencial e instalação de luminárias.',
  Hidráulica: 'Vazamentos, registros, torneiras, sifões e manutenção de tubulações.',
  Pintura: 'Paredes internas, fachadas, massa corrida e acabamento residencial.',
  'Construção e reformas': 'Alvenaria, pisos, revestimentos e pequenos reparos estruturais.',
  Marcenaria: 'Portas, armários, ajustes de dobradiças e móveis planejados.',
  Informática: 'Manutenção de notebooks, redes domésticas, formatação e upgrades.',
  Eletrodomésticos: 'Geladeiras, máquinas de lavar, micro-ondas e fogões.',
  'Outros serviços': 'Serralheria, jardinagem técnica, montagem de móveis e gerais.',
};

type AnuncioPublico = { id: string; titulo: string; categoria: CategoriaServico; bairro: string; localidade: string; valor_estimado: number | null; created_at: string; };

export function HomePage() {
  const { firebaseUser, perfil } = useAuth();
  const [anuncios, setAnuncios] = useState<AnuncioPublico[]>([]);
  const [carregandoAnuncios, setCarregandoAnuncios] = useState(true);

  useEffect(() => {
    let ativo = true;
    const carregar = async () => {
      const { data, error } = await supabase.rpc('list_public_service_requests', { p_limit: 8 });
      if (!ativo) return;
      if (error) { console.error('Não foi possível carregar os chamados públicos:', error.message); setAnuncios([]); }
      else { setAnuncios((data || []) as AnuncioPublico[]); }
      setCarregandoAnuncios(false);
    };
    void carregar();
    return () => { ativo = false; };
  }, []);

  const linkAnuncio = (id: string) => {
    if (!firebaseUser) return '/cadastro?tipo=PRESTADOR';
    return perfil?.tipo === 'PRESTADOR' ? `/chamados/${id}` : '/chamados';
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold tracking-wide text-blue-700">
                Sorocaba, São Paulo · Plataforma de Serviços
              </p>

              <h1
                className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-[#0B1F3A] leading-[1.12] tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                Reparos e manutenção com propostas claras e acompanhamento real.
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                O ReparoJá conecta moradores de Sorocaba que precisam resolver demandas
                residenciais ou técnicas a profissionais qualificados, centralizando
                chamados, orçamentos em reais (R$) e avaliações verificadas.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  to={firebaseUser ? '/chamados' : '/cadastro?tipo=CLIENTE'}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  Contratar profissional
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to={firebaseUser ? '/chamados' : '/cadastro?tipo=PRESTADOR'}
                  className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-[#0B1F3A] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  Oferecer serviços
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/hero_reparoja_sorocaba_1795980211483.jpg"
                  alt="Profissional realizando manutenção elétrica residencial em Sorocaba"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 bg-slate-50">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <p className="text-xs text-slate-500">Atuação local</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">Sorocaba e região</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Áreas atendidas</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5 tabular-nums">
                  8 categorias técnicas
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Contratação</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">
                  Proposta única aceita por chamado
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Confiança</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">
                  Avaliação de 1 a 5 estrelas após conclusão
                </p>
              </div>
            </div>
          </div>
        </section>


        {/* Chamados recentes publicados */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Oportunidades recentes</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight mt-1">Serviços que precisam de atendimento</h2>
              <p className="text-sm text-slate-600 mt-2">Veja solicitações abertas em Sorocaba e região.</p>
            </div>
            <Link to={firebaseUser ? '/chamados' : '/cadastro?tipo=PRESTADOR'} className="text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap">
              Ver oportunidades <ArrowRight className="inline w-4 h-4 ml-1" />
            </Link>
          </div>
          {carregandoAnuncios ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((item) => <div key={item} className="h-40 rounded-xl bg-slate-200 animate-pulse" />)}
            </div>
          ) : anuncios.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {anuncios.map((anuncio) => (
                <article key={anuncio.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col min-h-44 hover:border-blue-300 transition-colors">
                  <span className="text-xs font-semibold text-blue-700">{anuncio.categoria}</span>
                  <h3 className="text-base font-bold text-slate-900 mt-2 line-clamp-2">{anuncio.titulo}</h3>
                  <p className="text-xs text-slate-500 mt-2">{anuncio.bairro} · {anuncio.localidade}</p>
                  <div className="mt-auto pt-4 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-slate-500">Valor estimado</p>
                      <p className="text-sm font-bold text-slate-900">
                        {anuncio.valor_estimado == null ? 'A combinar' : new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(anuncio.valor_estimado)}
                      </p>
                    </div>
                    <Link to={linkAnuncio(anuncio.id)} className="text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap">Ver chamado →</Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center">
              <p className="font-semibold text-slate-800">Ainda não há chamados públicos disponíveis.</p>
              <p className="text-sm text-slate-500 mt-1">Quando um cliente publicar um serviço, ele aparecerá aqui.</p>
              <Link to={firebaseUser ? '/chamados' : '/cadastro?tipo=CLIENTE'} className="inline-flex mt-4 text-sm font-semibold text-blue-700 hover:text-blue-900">Publicar um chamado</Link>
            </div>
          )}
        </section>

        {/* Etapas de funcionamento */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
              Como o serviço acontece do início à conclusão
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
              Fluxo organizado para evitar ruídos na comunicação, orçamentos perdidos e
              contratações sem registro.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                num: '01. Publique o chamado',
                texto:
                  'O cliente descreve o problema, escolhe a categoria, informa o bairro e, se desejar, sugere um valor estimado.',
              },
              {
                num: '02. Compare propostas',
                texto:
                  'Prestadores avaliam a demanda e enviam propostas com valor em R$, prazo estimado e detalhes do atendimento.',
              },
              {
                num: '03. Acompanhe a execução',
                texto:
                  'Ao aceitar uma proposta, as demais são recusadas automaticamente e o prestador atualiza o andamento para Em andamento.',
              },
              {
                num: '04. Conclua e avalie',
                texto:
                  'Após o término, o cliente confirma a conclusão e registra uma avaliação de 1 a 5 estrelas para o profissional.',
              },
            ].map((etapa) => (
              <div
                key={etapa.num}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-base font-bold text-[#0B1F3A] mb-2">{etapa.num}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{etapa.texto}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Categorias */}
        <section className="bg-white border-y border-slate-200 py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
                  Categorias de manutenção disponíveis
                </h2>
                <p className="text-sm sm:text-base text-slate-600 mt-2">
                  Selecione uma área para publicar um chamado ou atuar como prestador.
                </p>
              </div>
              <Link
                to={firebaseUser ? '/chamados' : '/cadastro'}
                className="text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Ver chamados →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {CATEGORIAS_SERVICO.map((categoria) => {
                const Icone = ICONE_CATEGORIA[categoria];
                return (
                  <Link
                    key={categoria}
                    to={
                      firebaseUser
                        ? `/chamados?categoria=${encodeURIComponent(categoria)}`
                        : `/cadastro?categoria=${encodeURIComponent(categoria)}`
                    }
                    className="group bg-slate-50 hover:bg-white border border-slate-200 hover:border-blue-300 rounded-xl p-5 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#0B1F3A] text-white flex items-center justify-center mb-3 group-hover:bg-blue-700 transition-colors">
                      <Icone className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{categoria}</h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {DESCRICAO_CATEGORIA[categoria]}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Benefícios e Contexto Institucional */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
                <img
                  src="/src/assets/images/como_funciona_atendimento_1795980211628.jpg"
                  alt="Cliente e prestador alinhando orçamento residencial"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
                Benefícios para quem contrata e para quem executa
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-blue-700 font-semibold text-sm">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Comparação transparente</span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Receba propostas organizadas no mesmo chamado com preço em R$, prazo e
                    histórico do profissional.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-blue-700 font-semibold text-sm">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Privacidade preservada</span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Telefone de contato só é compartilhado entre cliente e prestador após a
                    contratação confirmada.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-blue-700 font-semibold text-sm">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Estados auditáveis</span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Cada mudança de status registra data, horário e responsável no histórico do
                    chamado em nuvem.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-blue-700 font-semibold text-sm">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Reputação real</span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Somente serviços concluídos podem ser avaliados, evitando notas artificiais ou
                    duplicadas.
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  to="/sobre"
                  className="text-sm font-semibold text-blue-700 hover:text-blue-800"
                >
                  Conhecer a história do projeto →
                </Link>
                <Link
                  to="/como-funciona"
                  className="text-sm font-semibold text-slate-700 hover:text-slate-900"
                >
                  Guia detalhado de uso →
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
