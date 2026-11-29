import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { auth, googleProvider } from '../lib/firebase';
import { buscarUsuarioPrivado, criarPerfilInicial } from '../services/firestoreService';
import type { CategoriaServico, TipoUsuario, UsuarioPrivado } from '../types/reparo';

interface CadastroParams {
  nome: string;
  email: string;
  telefone: string;
  dataNascimento: string;
  tipo: TipoUsuario;
  senha: string;
  descricao?: string;
  categorias?: CategoriaServico[];
}

interface AuthContextValue {
  firebaseUser: User | null;
  perfil: UsuarioPrivado | null;
  carregando: boolean;
  precisaCompletarPerfil: boolean;
  recarregarPerfil: () => Promise<void>;
  recarregarVerificacaoEmail: () => Promise<boolean>;
  reenviarVerificacaoEmail: () => Promise<void>;
  entrarComEmail: (email: string, senha: string) => Promise<void>;
  cadastrarComEmail: (params: CadastroParams) => Promise<void>;
  entrarComGoogle: () => Promise<{ novoUsuario: boolean }>;
  completarCadastroGoogle: (params: {
    nome: string;
    telefone: string;
    dataNascimento: string;
    tipo: TipoUsuario;
    descricao?: string;
    categorias?: CategoriaServico[];
  }) => Promise<void>;
  recuperarSenha: (email: string) => Promise<void>;
  sair: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<UsuarioPrivado | null>(null);
  const [carregando, setCarregando] = useState(true);

  const carregarPerfilDoUsuario = async (user: User | null) => {
    if (!user) {
      setPerfil(null);
      return;
    }
    const dados = await buscarUsuarioPrivado(user.uid);
    setPerfil(dados);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      try {
        await carregarPerfilDoUsuario(user);
      } catch (err) {
        console.error('Erro ao carregar perfil:', err);
        setPerfil(null);
      } finally {
        setCarregando(false);
      }
    });
    return () => unsub();
  }, []);

  const recarregarPerfil = async () => {
    if (!auth.currentUser) return;
    await carregarPerfilDoUsuario(auth.currentUser);
  };

  const recarregarVerificacaoEmail = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const atualizado = auth.currentUser;
    setFirebaseUser(atualizado);
    return Boolean(atualizado?.emailVerified);
  };

  const reenviarVerificacaoEmail = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const entrarComEmail = async (email: string, senha: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), senha);
    await carregarPerfilDoUsuario(cred.user);
  };

  const cadastrarComEmail = async (params: CadastroParams) => {
    const cred = await createUserWithEmailAndPassword(
      auth,
      params.email.trim(),
      params.senha
    );
    await updateProfile(cred.user, { displayName: params.nome.trim() });
    await criarPerfilInicial({
      uid: cred.user.uid,
      nome: params.nome,
      email: params.email,
      telefone: params.telefone,
      dataNascimento: params.dataNascimento,
      tipo: params.tipo,
      descricao: params.descricao,
      categorias: params.categorias,
      fotoUrl: '',
    });
    await sendEmailVerification(cred.user).catch(() => undefined);
    await carregarPerfilDoUsuario(cred.user);
  };

  const entrarComGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const existente = await buscarUsuarioPrivado(cred.user.uid);
    setPerfil(existente);
    return { novoUsuario: !existente };
  };

  const completarCadastroGoogle = async (params: {
    nome: string;
    telefone: string;
    dataNascimento: string;
    tipo: TipoUsuario;
    descricao?: string;
    categorias?: CategoriaServico[];
  }) => {
    const user = auth.currentUser;
    if (!user || !user.email) {
      throw new Error('Sessão do Google não encontrada.');
    }
    await criarPerfilInicial({
      uid: user.uid,
      nome: params.nome,
      email: user.email,
      telefone: params.telefone,
      dataNascimento: params.dataNascimento,
      tipo: params.tipo,
      descricao: params.descricao,
      categorias: params.categorias,
      fotoUrl: user.photoURL ?? '',
    });
    await carregarPerfilDoUsuario(user);
  };

  const recuperarSenha = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const sair = async () => {
    await signOut(auth);
    setPerfil(null);
  };

  const precisaCompletarPerfil = Boolean(firebaseUser && !carregando && !perfil);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        perfil,
        carregando,
        precisaCompletarPerfil,
        recarregarPerfil,
        recarregarVerificacaoEmail,
        reenviarVerificacaoEmail,
        entrarComEmail,
        cadastrarComEmail,
        entrarComGoogle,
        completarCadastroGoogle,
        recuperarSenha,
        sair,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
}
