import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';

export function SobrePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-12 lg:py-16 space-y-12">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-semibold text-blue-700">
              Desenvolvimento de Sistemas · 2026
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0B1F3A] tracking-tight">
              Sobre o ReparoJá
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              O ReparoJá nasceu como projeto escolar do curso de Desenvolvimento de Sistemas da{' '}
              <strong>E.E. Professora Rosemary de Mello Moreira Pereira</strong>, em Sorocaba (SP),
              com o propósito de resolver um problema cotidiano enfrentado por moradores e
              profissionais autônomos da cidade.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-100">
              <img
                src="/src/assets/images/sobre_reparoja_ferramentas_1795980211441.jpg"
                alt="Conjunto organizado de ferramentas profissionais de manutenção residencial"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
            <h2 className="text-lg font-bold text-[#0B1F3A]">O problema identificado</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Contratar manutenção residencial muitas vezes depende de indicações informais,
              mensagens soltas e falta de clareza sobre prazos e preços. Do outro lado, bons
              profissionais têm dificuldade para encontrar chamados próximos ao seu bairro e
              construir reputação verificável.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
            <h2 className="text-lg font-bold text-[#0B1F3A]">A solução proposta</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Centralizar todo o ciclo de serviço em nuvem: o cliente publica o chamado detalhado,
              compara propostas reais em R$, acompanha a execução passo a passo e avalia o
              prestador após a conclusão, com segurança e persistência garantidas.
            </p>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-[#0B1F3A]">Ficha técnica do projeto</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2 text-sm">
            <div>
              <p className="text-xs text-slate-500">Instituição</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                E.E. Professora Rosemary de Mello Moreira Pereira
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Cidade / Estado</p>
              <p className="font-semibold text-slate-900 mt-0.5">Sorocaba, São Paulo, Brasil</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Ano letivo</p>
              <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">2026</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Autenticação e Dados</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                Firebase Authentication &amp; Cloud Firestore
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Aplicação</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                React, TypeScript, Node.js &amp; Express
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Padrão regional</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                Português (BR), Real (R$) e DD/MM/AAAA
              </p>
            </div>
          </div>

          <div className="pt-4">
            <Link
              to="/cadastro"
              className="inline-flex items-center px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              Criar conta gratuitamente
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
