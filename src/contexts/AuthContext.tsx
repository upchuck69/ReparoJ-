import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { buscarUsuarioPrivado, criarPerfilInicial } from '../services/firestoreService';
import type { CategoriaServico, TipoUsuario, UsuarioPrivado } from '../types/reparo';

type AppUser = User & { uid: string; displayName: string | null; photoURL: string | null; emailVerified: boolean };
interface CadastroParams { nome:string;email:string;telefone:string;dataNascimento:string;tipo:TipoUsuario;senha:string;descricao?:string;categorias?:CategoriaServico[]; }
interface AuthContextValue {
 firebaseUser: AppUser | null; perfil:UsuarioPrivado|null; carregando:boolean; precisaCompletarPerfil:boolean;
 recarregarPerfil:()=>Promise<void>; recarregarVerificacaoEmail:()=>Promise<boolean>; reenviarVerificacaoEmail:()=>Promise<void>;
 entrarComEmail:(email:string,senha:string)=>Promise<void>; cadastrarComEmail:(params:CadastroParams)=>Promise<void>;
 entrarComGoogle:()=>Promise<{novoUsuario:boolean}>; completarCadastroGoogle:(params:{nome:string;telefone:string;dataNascimento:string;tipo:TipoUsuario;descricao?:string;categorias?:CategoriaServico[]})=>Promise<void>;
 recuperarSenha:(email:string)=>Promise<void>; sair:()=>Promise<void>;
}
const AuthContext=createContext<AuthContextValue|null>(null);
function adaptUser(user:User|null):AppUser|null {
 if(!user)return null;
 return Object.assign({},user,{uid:user.id,displayName:user.user_metadata?.full_name||user.user_metadata?.name||null,photoURL:user.user_metadata?.avatar_url||null,emailVerified:Boolean(user.email_confirmed_at)}) as AppUser;
}
export function AuthProvider({children}:{children:ReactNode}) {
 const [firebaseUser,setFirebaseUser]=useState<AppUser|null>(null);
 const [perfil,setPerfil]=useState<UsuarioPrivado|null>(null);
 const [carregando,setCarregando]=useState(true);
 const carregar=async(user:User|null)=>{setFirebaseUser(adaptUser(user));if(!user){setPerfil(null);return;}try{setPerfil(await buscarUsuarioPrivado(user.id));}catch(e){console.error('Erro ao carregar perfil Supabase:',e);setPerfil(null);}};
 useEffect(()=>{let active=true;supabase.auth.getSession().then(async({data,error})=>{if(error)console.error(error);if(active){await carregar(data.session?.user||null);setCarregando(false);}});const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{if(active){setFirebaseUser(adaptUser(session?.user||null));if(!session?.user){setPerfil(null);setCarregando(false);}else queueMicrotask(()=>{void buscarUsuarioPrivado(session.user.id).then(p=>{if(active)setPerfil(p);}).catch(e=>console.error(e)).finally(()=>{if(active)setCarregando(false);});});}});return()=>{active=false;subscription.unsubscribe();};},[]);
 const recarregarPerfil=async()=>{const {data:{user}}=await supabase.auth.getUser();if(user)await carregar(user);};
 const recarregarVerificacaoEmail=async()=>{const {data,error}=await supabase.auth.getUser();if(error)throw error;setFirebaseUser(adaptUser(data.user));return Boolean(data.user?.email_confirmed_at);};
 const reenviarVerificacaoEmail=async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user?.email)throw new Error('Entre na conta para reenviar a confirmação.');const {error}=await supabase.auth.resend({type:'signup',email:user.email});if(error)throw error;};
 const entrarComEmail=async(email:string,senha:string)=>{const {data,error}=await supabase.auth.signInWithPassword({email:email.trim(),password:senha});if(error)throw error;await carregar(data.user);};
 const cadastrarComEmail=async(p:CadastroParams)=>{const {data,error}=await supabase.auth.signUp({email:p.email.trim(),password:p.senha,options:{data:{nome:p.nome.trim(),telefone:p.telefone,data_nascimento:p.dataNascimento,tipo:p.tipo,descricao:p.descricao||'',categorias:p.categorias||[],foto_url:''},emailRedirectTo:window.location.origin+'/login'}});if(error)throw error;if(data.session)await carregar(data.user);else throw new Error('Cadastro criado. Confirme seu e-mail pelo link enviado para entrar no ReparoJá.');};
 const entrarComGoogle=async()=>{const {data:{user}}=await supabase.auth.getUser();if(user){const p=await buscarUsuarioPrivado(user.id);if(p){setPerfil(p);return{novoUsuario:false};}}
 const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin+'/completar-perfil',queryParams:{prompt:'select_account'}}});if(error)throw error;return{novoUsuario:true};};
 const completarCadastroGoogle=async(p:{nome:string;telefone:string;dataNascimento:string;tipo:TipoUsuario;descricao?:string;categorias?:CategoriaServico[]})=>{const {data:{user},error}=await supabase.auth.getUser();if(error||!user?.email)throw error||new Error('Sessão do Google não encontrada.');await criarPerfilInicial({uid:user.id,nome:p.nome,email:user.email,telefone:p.telefone,dataNascimento:p.dataNascimento,tipo:p.tipo,descricao:p.descricao,categorias:p.categorias,fotoUrl:user.user_metadata?.avatar_url||''});await recarregarPerfil();};
 const recuperarSenha=async(email:string)=>{const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+'/login'});if(error)throw error;};
 const sair=async()=>{const {error}=await supabase.auth.signOut();if(error)throw error;setPerfil(null);};
 const precisaCompletarPerfil=Boolean(firebaseUser&&!carregando&&!perfil);
 return <AuthContext.Provider value={{firebaseUser,perfil,carregando,precisaCompletarPerfil,recarregarPerfil,recarregarVerificacaoEmail,reenviarVerificacaoEmail,entrarComEmail,cadastrarComEmail,entrarComGoogle,completarCadastroGoogle,recuperarSenha,sair}}>{children}</AuthContext.Provider>;
}
export function useAuth():AuthContextValue{const ctx=useContext(AuthContext);if(!ctx)throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');return ctx;}
