import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="bg-[#0B1F3A] text-slate-300 border-t border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2 space-y-3">
          <p className="text-lg font-bold text-white tracking-tight">ReparoJá</p>
          <p className="text-sm text-slate-300 leading-relaxed max-w-md">
            Plataforma web de serviços de reparo e manutenção para conectar clientes e
            profissionais em Sorocaba, São Paulo.
          </p>
          <p className="text-xs text-slate-400">
            Projeto de Desenvolvimento de Sistemas (2026) · E.E. Professora Rosemary de Mello
            Moreira Pereira · Sorocaba - SP
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-3">Plataforma</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/" className="hover:text-white transition-colors">
                Página inicial
              </Link>
            </li>
            <li>
              <Link to="/como-funciona" className="hover:text-white transition-colors">
                Como funciona
              </Link>
            </li>
            <li>
              <Link to="/sobre" className="hover:text-white transition-colors">
                Sobre o projeto
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-3">Acesso</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/cadastro" className="hover:text-white transition-colors">
                Criar conta
              </Link>
            </li>
            <li>
              <Link to="/login" className="hover:text-white transition-colors">
                Entrar no sistema
              </Link>
            </li>
            <li>
              <Link to="/recuperar-senha" className="hover:text-white transition-colors">
                Recuperar senha
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>© 2026 ReparoJá · Sorocaba, São Paulo, Brasil</span>
          <span>Moeda: Real brasileiro (R$) · Datas em DD/MM/AAAA</span>
        </div>
      </div>
    </footer>
  );
}
