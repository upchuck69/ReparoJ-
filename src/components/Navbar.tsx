import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function Navbar() {
  const { firebaseUser, perfil } = useAuth();
  const [menuAberto, setMenuAberto] = useState(false);
  const navigate = useNavigate();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
      isActive
        ? 'text-blue-700 border-blue-700'
        : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <Link
          to="/"
          className="text-xl font-extrabold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0"
        >
          ReparoJá
        </Link>

        <nav className="hidden md:flex items-center gap-7" aria-label="Navegação principal">
          <NavLink to="/" end className={linkClass}>
            Início
          </NavLink>
          <NavLink to="/como-funciona" className={linkClass}>
            Como funciona
          </NavLink>
          <NavLink to="/planos" className={linkClass}>
            Planos
          </NavLink>
          <NavLink to="/sobre" className={linkClass}>
            Sobre
          </NavLink>
          {firebaseUser ? (
            <NavLink to="/chamados" className={linkClass}>
              Chamados
            </NavLink>
          ) : (
            <NavLink to="/login" className={linkClass}>
              Entrar
            </NavLink>
          )}
        </nav>

        <div className="hidden md:flex items-center shrink-0">
          {firebaseUser ? (
            <button
              type="button"
              onClick={() => navigate(perfil ? '/painel' : '/completar-perfil')}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {perfil ? 'Meu Painel' : 'Completar perfil'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/cadastro')}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Criar conta
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuAberto((prev) => !prev)}
          className="md:hidden p-2 text-slate-700 hover:text-slate-900 rounded-lg border border-slate-200 cursor-pointer"
          aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
        >
          {menuAberto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {menuAberto && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <Link
            to="/"
            onClick={() => setMenuAberto(false)}
            className="block py-2 text-sm font-medium text-slate-700 hover:text-blue-700"
          >
            Início
          </Link>
          <Link
            to="/como-funciona"
            onClick={() => setMenuAberto(false)}
            className="block py-2 text-sm font-medium text-slate-700 hover:text-blue-700"
          >
            Como funciona
          </Link>
          <Link
            to="/planos"
            onClick={() => setMenuAberto(false)}
            className="block py-2 text-sm font-medium text-slate-700 hover:text-blue-700"
          >
            Planos
          </Link>
          <Link
            to="/sobre"
            onClick={() => setMenuAberto(false)}
            className="block py-2 text-sm font-medium text-slate-700 hover:text-blue-700"
          >
            Sobre
          </Link>
          {firebaseUser ? (
            <>
              <Link
                to="/chamados"
                onClick={() => setMenuAberto(false)}
                className="block py-2 text-sm font-medium text-slate-700 hover:text-blue-700"
              >
                Chamados
              </Link>
              <Link
                to={perfil ? '/painel' : '/completar-perfil'}
                onClick={() => setMenuAberto(false)}
                className="block w-full text-center mt-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg"
              >
                {perfil ? 'Meu Painel' : 'Completar perfil'}
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                onClick={() => setMenuAberto(false)}
                className="block py-2 text-sm font-medium text-slate-700 hover:text-blue-700"
              >
                Entrar
              </Link>
              <Link
                to="/cadastro"
                onClick={() => setMenuAberto(false)}
                className="block w-full text-center mt-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg"
              >
                Criar conta
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
