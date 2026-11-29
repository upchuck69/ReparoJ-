import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.languageCode = 'pt-BR';

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function extrairMensagemErro(error: unknown): string {
  if (!(error instanceof Error)) return 'Ocorreu um erro inesperado.';
  const raw = error.message;
  try {
    const parsed = JSON.parse(raw) as FirestoreErrorInfo;
    if (parsed.error?.includes('Missing or insufficient permissions')) {
      return 'Permissão negada pelo banco de dados. Verifique se seu e-mail está confirmado e se você tem autorização para esta ação.';
    }
    if (parsed.error?.includes('Quota exceeded')) {
      return 'Cota diária gratuita do Firestore excedida. Tente novamente amanhã ou verifique o plano do projeto.';
    }
    return parsed.error || raw;
  } catch {
    if (raw.includes('auth/email-already-in-use')) {
      return 'Este e-mail já está cadastrado. Tente entrar ou recuperar sua senha.';
    }
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
      return 'E-mail ou senha incorretos. Verifique seus dados e tente novamente.';
    }
    if (raw.includes('auth/weak-password')) {
      return 'A senha deve ter no mínimo 6 caracteres.';
    }
    if (raw.includes('auth/operation-not-allowed')) {
      return 'Login com e-mail e senha ainda não foi ativado no painel do Firebase Authentication. Use "Entrar com Google" ou ative o provedor E-mail/Senha no Console do Firebase.';
    }
    if (raw.includes('auth/popup-closed-by-user')) {
      return 'A janela de login foi fechada antes da conclusão.';
    }
    if (raw.includes('auth/too-many-requests')) {
      return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.';
    }
    return raw;
  }
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Verifique a configuração do Firebase: o cliente está offline.');
    }
  }
}

void testConnection();
