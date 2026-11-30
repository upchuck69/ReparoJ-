import { Check, Crown, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';

const recursosGratuitos = [
  'Criar e manter seu perfil',
  'Consultar chamados disponíveis',
  'Enviar propostas conforme as regras da plataforma',
  'Acompanhar serviços e avaliações',
];

const recursosPremium = [
  'Todos os recursos do plano gratuito',
  'Maior limite de divulgação de serviços',
  'Destaque do perfil nas áreas de descoberta',
  'Estatísticas de visualização e desempenho',
  'Selo de perfil Premium',
  'Ferramentas adicionais de divulgação',
];

function ConteudoPlanos() {
  const { perfil } = useAuth();
  return (
    <div className="space-y-7">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Planos ReparoJá</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-2">Escolha como quer usar a plataforma</h2>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          O plano gratuito permite começar sem mensalidade. O Premium foi pensado para profissionais que desejam ampliar sua divulgação.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 max-w-5xl">
        <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col">
          <div>
            <p className="text-sm font-semibold text-slate-600">Gratuito</p>
            <div className="flex items-baseline gap-1 mt-3">
              <span className="text-4xl font-extrabold text-[#0B1F3A]">R$ 0</span>
              <span className="text-sm text-slate-500">/ sempre</span>
            </div>
            <p className="text-sm text-slate-600 mt-3">Para conhecer e utilizar os recursos essenciais do ReparoJá.</p>
          </div>
          <ul className="space-y-3 mt-7 flex-1">
            {recursosGratuitos.map((item) => <li key={item} className="flex gap-2.5 text-sm text-slate-700"><Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />{item}</li>)}
          </ul>
          <div className="mt-8 rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">
            {perfil ? 'Você pode continuar usando o ReparoJá gratuitamente.' : 'Crie sua conta e comece gratuitamente.'}
          </div>
        </section>

        <section className="bg-[#0B1F3A] border border-[#0B1F3A] rounded-2xl p-6 flex flex-col text-white relative overflow-hidden">
          <div className="flex items-center gap-2 text-blue-200"><Crown className="w-4 h-4" /><p className="text-sm font-semibold">Premium</p></div>
          <div className="flex items-baseline gap-1 mt-3">
            <span className="text-4xl font-extrabold">R$ 49,90</span>
            <span className="text-sm text-slate-300">/ mês</span>
          </div>
          <p className="text-sm text-slate-300 mt-3">Para profissionais que querem mais visibilidade e ferramentas de divulgação.</p>
          <ul className="space-y-3 mt-7 flex-1">
            {recursosPremium.map((item) => <li key={item} className="flex gap-2.5 text-sm text-slate-100"><Check className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />{item}</li>)}
          </ul>
          <div className="mt-8 rounded-lg border border-white/20 bg-white/10 px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="w-4 h-4" />Disponível em breve</div>
            <p className="text-xs text-slate-300 mt-1">A contratação e a cobrança recorrente ainda não estão ativadas. Nenhum pagamento será solicitado nesta versão.</p>
          </div>
        </section>
      </div>

      <div className="max-w-5xl rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="font-semibold text-slate-900">Transparência sobre pagamentos</h3>
        <p className="text-sm text-slate-600 mt-1 leading-relaxed">
          Os valores e benefícios acima apresentam a proposta comercial do projeto. A integração de assinatura, cobrança automática e gestão de pagamentos ainda precisa ser conectada e testada antes de vender o Premium.
        </p>
        {!perfil && <Link to="/cadastro" className="inline-flex mt-4 text-sm font-semibold text-blue-700 hover:text-blue-900">Criar conta gratuita →</Link>}
      </div>
    </div>
  );
}

export function PlanosPage() {
  const { firebaseUser, perfil } = useAuth();
  if (firebaseUser && perfil) {
    return <AppShell titulo="Assinatura e planos" subtitulo="Consulte os planos disponíveis no ReparoJá."><ConteudoPlanos /></AppShell>;
  }
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-extrabold text-[#0B1F3A]">ReparoJá</Link>
          <div className="flex gap-3 text-sm font-semibold"><Link to="/login" className="text-slate-600 py-2">Entrar</Link><Link to="/cadastro" className="text-white bg-blue-700 rounded-lg px-4 py-2">Criar conta</Link></div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10"><ConteudoPlanos /></main>
    </div>
  );
}
