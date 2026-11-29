import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { DecodedIdToken } from 'firebase-admin/auth';

const CATEGORIAS_VALIDAS = [
  'Elétrica',
  'Hidráulica',
  'Pintura',
  'Construção e reformas',
  'Marcenaria',
  'Informática',
  'Eletrodomésticos',
  'Outros serviços',
] as const;

const BAIRROS_SOROCABA = [
  'Campolim',
  'Centro',
  'Trujillo',
  'Éden',
  'Wanel Ville',
  'Jardim Faculdade',
  'Vila Santana',
  'Santa Rosália',
  'Cerrado',
  'Além Ponte',
  'Vila Hortência',
  'Jardim Simus',
  'Ipiranga',
  'Brigadeiro Tobias',
  'Aparecidinha',
  'Outro bairro de Sorocaba',
] as const;

const STATUS_CHAMADO = [
  'ABERTO',
  'EM_NEGOCIACAO',
  'CONTRATADO',
  'EM_ANDAMENTO',
  'CONCLUIDO',
  'CANCELADO',
] as const;

type StatusChamado = (typeof STATUS_CHAMADO)[number];

interface FirebaseConfigFile {
  projectId: string;
  firestoreDatabaseId?: string;
}

function loadProjectId(): string | null {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw) as FirebaseConfigFile;
    if (!parsed.projectId || parsed.projectId === 'remixed-project-id') {
      return null;
    }
    return parsed.projectId;
  } catch {
    return null;
  }
}

const projectId = loadProjectId();
const adminApp = projectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId })
  : null;

interface AuthenticatedRequest extends Request {
  authUser?: DecodedIdToken;
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\u0000/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizeMultiline(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\u0000/g, '')
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen);
}

function calcularIdade(dataNascimento: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataNascimento)) return null;
  const [anoStr, mesStr, diaStr] = dataNascimento.split('-');
  const ano = Number(anoStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);
  const nascimento = new Date(Date.UTC(ano, mes - 1, dia));
  if (
    Number.isNaN(nascimento.getTime()) ||
    nascimento.getUTCFullYear() !== ano ||
    nascimento.getUTCMonth() !== mes - 1 ||
    nascimento.getUTCDate() !== dia
  ) {
    return null;
  }
  const hoje = new Date();
  let idade = hoje.getUTCFullYear() - ano;
  const m = hoje.getUTCMonth() + 1 - mes;
  if (m < 0 || (m === 0 && hoje.getUTCDate() < dia)) {
    idade -= 1;
  }
  return idade;
}

function isValidUrlOrEmpty(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!adminApp) {
    res.status(503).json({
      erro: 'Configuração do Firebase no servidor indisponível.',
    });
    return;
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ erro: 'Token de autenticação ausente.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ erro: 'Token de autenticação inválido.' });
    return;
  }
  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    req.authUser = decoded;
    next();
  } catch {
    res.status(401).json({ erro: 'Sessão expirada ou token inválido. Faça login novamente.' });
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // 1. Healthcheck para Google Cloud Run e monitoramento
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      servico: 'ReparoJá API',
      cidade: 'Sorocaba - SP',
      firebaseConfigurado: Boolean(adminApp),
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Catálogo oficial de categorias e bairros
  app.get('/api/categorias', (_req: Request, res: Response) => {
    res.json({
      categorias: CATEGORIAS_VALIDAS,
      bairrosSorocaba: BAIRROS_SOROCABA,
      estadosChamado: STATUS_CHAMADO,
    });
  });

  // 3. Verificação de sessão via Firebase ID Token
  app.post('/api/auth/sessao', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({
      autenticado: true,
      uid: req.authUser?.uid ?? null,
      email: req.authUser?.email ?? null,
      emailVerificado: Boolean(req.authUser?.email_verified),
    });
  });

  // 4. Validação de cadastro no servidor (idade >= 18, tipo obrigatório, sanitização)
  app.post('/api/validacao/cadastro', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const nome = sanitizeText(body?.nome, 100);
    const email = sanitizeText(body?.email, 150).toLowerCase();
    const telefone = sanitizeText(body?.telefone, 25);
    const dataNascimento = sanitizeText(body?.dataNascimento, 10);
    const tipo = body?.tipo;
    const descricao = sanitizeMultiline(body?.descricao ?? '', 1000);
    const rawCategorias = Array.isArray(body?.categorias) ? body.categorias : [];
    const categorias = rawCategorias
      .filter((c): c is string => typeof c === 'string' && (CATEGORIAS_VALIDAS as readonly string[]).includes(c))
      .slice(0, 8);

    if (nome.length < 2) {
      res.status(400).json({ erro: 'Informe o nome completo (mínimo de 2 caracteres).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ erro: 'Informe um endereço de e-mail válido.' });
      return;
    }
    const digitosTelefone = telefone.replace(/\D/g, '');
    if (digitosTelefone.length < 10 || digitosTelefone.length > 13) {
      res.status(400).json({ erro: 'Informe um telefone válido com DDD (ex: (15) 99999-9999).' });
      return;
    }
    const idade = calcularIdade(dataNascimento);
    if (idade === null || idade < 18 || idade > 120) {
      res.status(400).json({
        erro: 'É necessário ter no mínimo 18 anos completos para se cadastrar no ReparoJá.',
      });
      return;
    }
    if (tipo !== 'CLIENTE' && tipo !== 'PRESTADOR') {
      res.status(400).json({ erro: 'Selecione um tipo de conta válido: CLIENTE ou PRESTADOR.' });
      return;
    }

    res.json({
      valido: true,
      dados: {
        nome,
        email,
        telefone,
        dataNascimento,
        tipo,
        descricao,
        categorias: tipo === 'PRESTADOR' ? categorias : [],
      },
    });
  });

  // 5. Validação de atualização de perfil autorizado
  app.post('/api/validacao/perfil', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const nome = sanitizeText(body?.nome, 100);
    const telefone = sanitizeText(body?.telefone, 25);
    const descricao = sanitizeMultiline(body?.descricao ?? '', 1000);
    const fotoUrl = sanitizeText(body?.fotoUrl ?? '', 500);
    const rawCategorias = Array.isArray(body?.categorias) ? body.categorias : [];
    const categorias = rawCategorias
      .filter((c): c is string => typeof c === 'string' && (CATEGORIAS_VALIDAS as readonly string[]).includes(c))
      .slice(0, 8);

    if (nome.length < 2) {
      res.status(400).json({ erro: 'O nome deve ter ao menos 2 caracteres.' });
      return;
    }
    const digitosTelefone = telefone.replace(/\D/g, '');
    if (digitosTelefone.length < 10 || digitosTelefone.length > 13) {
      res.status(400).json({ erro: 'Informe um telefone válido com DDD.' });
      return;
    }
    if (!isValidUrlOrEmpty(fotoUrl)) {
      res.status(400).json({ erro: 'A URL da foto de perfil deve começar com https:// ou http://.' });
      return;
    }

    res.json({
      valido: true,
      dados: {
        nome,
        telefone,
        descricao,
        fotoUrl,
        categorias,
      },
    });
  });

  // 6. Validação de chamado no servidor
  app.post('/api/validacao/chamado', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const titulo = sanitizeText(body?.titulo, 120);
    const descricao = sanitizeMultiline(body?.descricao, 2000);
    const categoria = body?.categoria;
    const localidade = sanitizeText(body?.localidade || 'Sorocaba - SP', 100);
    const bairro = sanitizeText(body?.bairro, 100);
    const valorRaw = body?.valorEstimado;

    if (titulo.length < 5) {
      res.status(400).json({ erro: 'O título do chamado deve ter no mínimo 5 caracteres.' });
      return;
    }
    if (descricao.length < 15) {
      res.status(400).json({ erro: 'Descreva o problema com pelo menos 15 caracteres.' });
      return;
    }
    if (typeof categoria !== 'string' || !(CATEGORIAS_VALIDAS as readonly string[]).includes(categoria)) {
      res.status(400).json({ erro: 'Selecione uma categoria de serviço válida.' });
      return;
    }
    if (localidade.length < 2 || bairro.length < 2) {
      res.status(400).json({ erro: 'Informe a localidade e o bairro do atendimento.' });
      return;
    }

    let valorEstimado: number | null = null;
    if (valorRaw !== null && valorRaw !== undefined && valorRaw !== '') {
      const parsed = Number(valorRaw);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1000000) {
        res.status(400).json({ erro: 'O valor estimado deve ser um número válido entre R$ 0 e R$ 1.000.000.' });
        return;
      }
      valorEstimado = Math.round(parsed * 100) / 100;
    }

    res.json({
      valido: true,
      dados: {
        titulo,
        descricao,
        categoria,
        localidade,
        bairro,
        valorEstimado,
      },
    });
  });

  // 7. Validação de proposta no servidor
  app.post('/api/validacao/proposta', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const valor = Number(body?.valor);
    const descricao = sanitizeMultiline(body?.descricao, 1500);
    const prazo = sanitizeText(body?.prazo, 80);

    if (!Number.isFinite(valor) || valor <= 0 || valor > 1000000) {
      res.status(400).json({ erro: 'Informe um valor de proposta maior que R$ 0,00.' });
      return;
    }
    if (descricao.length < 10) {
      res.status(400).json({ erro: 'Detalhe a proposta com pelo menos 10 caracteres.' });
      return;
    }
    if (prazo.length < 2) {
      res.status(400).json({ erro: 'Informe o prazo estimado para conclusão do serviço.' });
      return;
    }

    res.json({
      valido: true,
      dados: {
        valor: Math.round(valor * 100) / 100,
        descricao,
        prazo,
      },
    });
  });

  // 8. Validação da máquina de estados de transição de chamados
  app.post('/api/validacao/transicao', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const statusAtual = body?.statusAtual as StatusChamado;
    const novoStatus = body?.novoStatus as StatusChamado;
    const papel = body?.papel;

    const transicoesPermitidas: Record<StatusChamado, Partial<Record<StatusChamado, 'CLIENTE' | 'PRESTADOR'>>> = {
      ABERTO: {
        EM_NEGOCIACAO: 'PRESTADOR',
        CONTRATADO: 'CLIENTE',
        CANCELADO: 'CLIENTE',
      },
      EM_NEGOCIACAO: {
        CONTRATADO: 'CLIENTE',
        CANCELADO: 'CLIENTE',
      },
      CONTRATADO: {
        EM_ANDAMENTO: 'PRESTADOR',
      },
      EM_ANDAMENTO: {
        CONCLUIDO: 'CLIENTE',
      },
      CONCLUIDO: {},
      CANCELADO: {},
    };

    if (!STATUS_CHAMADO.includes(statusAtual) || !STATUS_CHAMADO.includes(novoStatus)) {
      res.status(400).json({ erro: 'Status informado é inválido.' });
      return;
    }

    const papelExigido = transicoesPermitidas[statusAtual]?.[novoStatus];
    if (!papelExigido) {
      res.status(422).json({
        erro: `Transição de estado não permitida: ${statusAtual} para ${novoStatus}.`,
      });
      return;
    }

    if (papel !== papelExigido) {
      res.status(403).json({
        erro: `Apenas o ${papelExigido === 'CLIENTE' ? 'cliente contratante' : 'prestador responsável'} pode executar esta ação.`,
      });
      return;
    }

    res.json({ valido: true, statusAtual, novoStatus, papel });
  });

  // 9. Validação de avaliação no servidor
  app.post('/api/validacao/avaliacao', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const nota = Number(body?.nota);
    const comentario = sanitizeMultiline(body?.comentario ?? '', 800);

    if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
      res.status(400).json({ erro: 'A nota da avaliação deve ser um número inteiro de 1 a 5 estrelas.' });
      return;
    }

    res.json({
      valido: true,
      dados: {
        nota,
        comentario,
      },
    });
  });

  // Tratamento padrão para rotas /api inexistentes
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ erro: 'Endpoint da API não encontrado.' });
  });

  // Servir frontend Vite (desenvolvimento) ou dist/ (produção Cloud Run)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`ReparoJá servidor ativo na porta ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Falha ao iniciar servidor ReparoJá:', err);
  process.exit(1);
});
