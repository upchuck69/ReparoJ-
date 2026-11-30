import { Check, Crown, Briefcase, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';

const planos = [
  {
    nome: 'Gratuito',
    preco: 'R$ 0',
    periodo: 'para sempre',
    descricao: 'Para quem quer conhecer e começar a usar o ReparoJá.',
    recursos: [
      'Criar e manter seu perfil',
      'Consultar chamados disponíveis',
      'Enviar propostas conforme as regras da plataforma',
      'Publicar chamados para encontrar profissionais',
      'Acompanhar serviços e avaliações',
    ],
    destaque: false,
    icone: Check,
  },
  {
    nome: 'Profissional',
    preco: 'R$ 24,90',
    periodo: 'por mês',
    descricao: 'Para profissionais que estão construindo sua clientela.',
    recursos: [
      'Todos os recursos do plano Gratuito',
      'Limites ampliados para divulgação e propostas',
      'Mais espaço para apresentar seus serviços',
      'Estatísticas básicas de desempenho',
    ],
    destaque: false,
    icone: Briefcase,
  },
  {
    nome: 'Premium',
    preco: 'R$ 49,90',
    periodo: 'por mês',
    descricao: 'Para profissionais que querem ampliar sua presença na plataforma.',
    recursos: [
      'Todos os recursos do plano Profissional',
      'Maior destaque do perfil nas buscas',
      'Selo de perfil Premium',
      'Estatísticas completas de desempenho',
      'Ferramentas adicionais de divulgação',
    ],
    destaque: true,
    icone: Crown,
  },
];

function ConteudoPlanos() {
  const { perfil } = useAuth();

  return (
    <div className="space-y-7">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Planos ReparoJá</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-2">Um plano para cada etapa</h2>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          Comece gratuitamente e conheça as opções pensadas para profissionais que desejam divulgar seus serviços.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 max-w-6xl">
        {planos.map((plano) => {
          const Icone = plano.icone;
          return (
            <section
              key={plano.nome}
              className={`rounded-2xl p-6 flex flex-col border ${plano.destaque ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white' : 'bg-white border-slate-200 text-slate-900'}`}
            >
              <div className={`flex items-center gap-2 ${plano.destaque ? 'text-blue-200' : 'text-slate-600'}`}>
                <Icone className="w-4 h-4" />
                <p className="text-sm font-semibold">{plano.nome}</p>
                {plano.destaque && <span className="ml-auto text-[11px] font-semibold rounded-full bg-white/15 px-2.5 py-1">Mais completo</span>}
              </div>

              <div className="flex items-baseline gap-1 mt-4">
                <span className="text-3xl font-extrabold">{plano.preco}</span>
                <span className={`text-xs ${plano.destaque ? 'text-slate-300' : 'text-slate-500'}`}>/ {plano.periodo}</span>
              </div>

              <p className={`text-sm mt-3 min-h-10 ${plano.destaque ? 'text-slate-300' : 'text-slate-600'}`}>{plano.descricao}</p>

              <ul className="space-y-3 mt-6 flex-1">
                {plano.recursos.map((item) => (
                  <li key={item} className={`flex gap-2.5 text-sm ${plano.destaque ? 'text-slate-100' : 'text-slate-700'}`}>
                    <Check className={`w-4 h-4 shrink-0 mt-0.5 ${plano.destaque ? 'text-emerald-300' : 'text-emerald-600'}`} />
                    {item}
                  </li>
                ))}
              </ul>

              <div className={`mt-7 rounded-lg px-4 py-3 text-sm font-semibold ${plano.destaque ? 'border border-white/20 bg-white/10 text-white' : 'border border-slate-200 bg-slate-50 text-slate-700'}`}>
                {plano.nome === 'Gratuito'
                  ? (perfil ? 'Você pode continuar usando gratuitamente.' : 'Crie sua conta e comece gratuitamente.')
                  : 'Plano previsto para uma próxima atualização.'}
              </div>
            </section>
          );
        })}
      </div>

      <div className="max-w-6xl rounded-xl border border-blue-200 bg-blue-50 p-5">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-slate-900">Pagamentos ainda não disponíveis</h3>
            <p className="text-sm text-slate-700 mt-1 leading-relaxed">
              Nesta versão, você pode usar o ReparoJá gratuitamente. Os planos Profissional e Premium são uma prévia das opções futuras. Assinaturas e cobranças serão liberadas em uma próxima atualização. Você não será cobrado agora.
            </p>
          </div>
        </div>
        {!perfil && (
          <Link to="/cadastro" className="inline-flex mt-4 text-sm font-semibold text-blue-700 hover:text-blue-900">
            Criar conta gratuita →
          </Link>
        )}
      </div>
    </div>
  );
}

export function PlanosPage() {
  const { firebaseUser, perfil } = useAuth();
  if (firebaseUser && perfil) {
    return <AppShell titulo="Planos" subtitulo="Conheça as opções do ReparoJá."><ConteudoPlanos /></AppShell>;
  }
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-extrabold text-[#0B1F3A]">ReparoJá</Link>
          <div className="flex gap-3 text-sm font-semibold">
            <Link to="/login" className="text-slate-600 py-2">Entrar</Link>
            <Link to="/cadastro" className="text-white bg-blue-700 rounded-lg px-4 py-2">Criar conta</Link>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10"><ConteudoPlanos /></main>
    </div>
  );
}
