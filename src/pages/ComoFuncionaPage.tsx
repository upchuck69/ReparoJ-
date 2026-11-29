import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';

export function ComoFuncionaPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-12 lg:py-16 space-y-12">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold text-blue-700">Guia de utilização</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0B1F3A] tracking-tight">
            Como funciona o ReparoJá
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Entenda as permissões de cada perfil e o ciclo completo de estados que garante
            segurança para clientes e prestadores.
          </p>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-[#0B1F3A]">Para Clientes</h2>
            <ol className="space-y-3 text-sm text-slate-600 leading-relaxed list-decimal list-inside">
              <li>Cadastre-se selecionando o perfil <strong>Cliente</strong> (mínimo 18 anos).</li>
              <li>Publique um chamado com título, categoria, bairro em Sorocaba e descrição.</li>
              <li>Aguarde propostas de prestadores interessados e compare valores e prazos.</li>
              <li>
                Aceite a melhor proposta — as demais são recusadas automaticamente e o chamado passa
                para <strong>Contratado</strong>.
              </li>
              <li>
                Após o prestador executar o serviço, confirme a conclusão e registre sua avaliação
                de 1 a 5 estrelas.
              </li>
            </ol>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-[#0B1F3A]">Para Prestadores</h2>
            <ol className="space-y-3 text-sm text-slate-600 leading-relaxed list-decimal list-inside">
              <li>
                Cadastre-se selecionando o perfil <strong>Prestador</strong> e informe suas
                especialidades.
              </li>
              <li>Explore chamados abertos filtrando por categoria, status ou título.</li>
              <li>
                Envie uma proposta única por chamado informando valor em R$, prazo e escopo.
              </li>
              <li>
                Quando sua proposta for aceita, acesse o contato do cliente e clique em{' '}
                <strong>Iniciar serviço</strong>.
              </li>
              <li>
                Acompanhe seus serviços concluídos e sua média de avaliações diretamente no painel.
              </li>
            </ol>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="text-xl font-bold text-[#0B1F3A]">Ciclo de estados do chamado</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            {[
              {
                estado: 'ABERTO',
                desc: 'Publicado pelo cliente e visível para prestadores enviarem propostas.',
              },
              {
                estado: 'EM_NEGOCIACAO',
                desc: 'Já recebeu ao menos uma proposta e aguarda decisão do cliente.',
              },
              {
                estado: 'CONTRATADO',
                desc: 'Proposta aceita em transação segura; novas propostas são bloqueadas.',
              },
              {
                estado: 'EM_ANDAMENTO',
                desc: 'Prestador iniciou o atendimento após alinhamento com o cliente.',
              },
              {
                estado: 'CONCLUIDO',
                desc: 'Cliente confirmou a entrega do serviço e liberou a avaliação.',
              },
              {
                estado: 'CANCELADO',
                desc: 'Encerrado pelo cliente antes de qualquer contratação.',
              },
            ].map((item) => (
              <div key={item.estado} className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <p className="font-mono text-xs font-semibold text-blue-700">{item.estado}</p>
                <p className="text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/cadastro?tipo=CLIENTE"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              Cadastrar como Cliente
            </Link>
            <Link
              to="/cadastro?tipo=PRESTADOR"
              className="px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cadastrar como Prestador
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
