export function extrairMensagemErro(error: unknown): string {
 if (!(error instanceof Error)) return 'Ocorreu um erro inesperado.';
 const raw=error.message;
 if (/Invalid login credentials/i.test(raw)) return 'E-mail ou senha incorretos.';
 if (/User already registered|already registered/i.test(raw)) return 'Este e-mail já está cadastrado. Tente entrar ou recuperar sua senha.';
 if (/Password should be at least|weak password/i.test(raw)) return 'A senha deve ter no mínimo 6 caracteres.';
 if (/Email not confirmed/i.test(raw)) return 'Confirme seu e-mail antes de entrar.';
 if (/redirect|provider is not enabled/i.test(raw)) return 'Ative o provedor correspondente em Supabase > Authentication > Sign In / Providers e confira a URL de redirecionamento.';
 return raw;
}
