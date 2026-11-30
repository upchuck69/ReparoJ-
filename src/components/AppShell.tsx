import { ClipboardList, CreditCard, Home, LayoutDashboard, LogOut, UserCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ConfirmModal } from './ConfirmModal';
import { EmailVerificationBanner } from './EmailVerificationBanner';

export function AppShell({
  titulo,
  subtitulo,
  acaoTopo,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  acaoTopo?: ReactNode;
  children: ReactNode;
}) {
  const { perfil, sair } = useAuth();
  const navigate = useNavigate();
  const [confirmSair, setConfirmSair] = useState(false);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-blue-700 text-white'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const handleLogout = async () => {
    await sair();
    setConfirmSair(false);
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-[#0B1F3A] text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <NavLink
              to="/"
              className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
            >
              ReparoJá
            </NavLink>
            <span className="hidden sm:inline text-xs text-slate-300">
              {perfil?.tipo === 'CLIENTE' ? 'Área do Cliente' : 'Área do Prestador'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline text-sm text-slate-200 truncate max-w-[220px]">
              {perfil?.nome}
            </span>
            <button
              type="button"
              onClick={() => setConfirmSair(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white border border-slate-700 hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 lg:py-8 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 lg:gap-8">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav
            aria-label="Menu do painel"
            className="bg-white border border-slate-200 rounded-xl p-3 flex lg:flex-col gap-1.5 overflow-x-auto"
          >
            <NavLink to="/painel" className={navClass}>
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Painel</span>
            </NavLink>
            <NavLink to="/chamados" className={navClass}>
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span>Chamados</span>
            </NavLink>
            <NavLink to="/perfil" className={navClass}>
              <UserCircle className="w-4 h-4 shrink-0" />
              <span>Meu Perfil</span>
            </NavLink>
            <NavLink to="/planos" className={navClass}>
              <CreditCard className="w-4 h-4 shrink-0" />
              <span>Assinatura e planos</span>
            </NavLink>
            <NavLink to="/" className={navClass}>
              <Home className="w-4 h-4 shrink-0" />
              <span>Site público</span>
            </NavLink>
          </nav>
        </aside>

        <main className="min-w-0">
          <EmailVerificationBanner />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{titulo}</h1>
              {subtitulo && <p className="text-sm text-slate-600 mt-1">{subtitulo}</p>}
            </div>
            {acaoTopo && <div className="shrink-0">{acaoTopo}</div>}
          </div>

          {children}
        </main>
      </div>

      <ConfirmModal
        aberto={confirmSair}
        titulo="Encerrar sessão"
        descricao="Deseja realmente sair da sua conta no ReparoJá?"
        textoConfirmar="Sair da conta"
        onConfirmar={handleLogout}
        onCancelar={() => setConfirmSair(false)}
      />
    </div>
  );
}
