import { supabase } from '../lib/supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { Avaliacao, CategoriaServico, Chamado, ChamadoContato, HistoricoChamado, Proposta, TipoUsuario, UsuarioPrivado, UsuarioPublico } from '../types/reparo';
import { apiValidacao } from './api';

type Row = Record<string, any>;
type Unsubscribe = () => void;
const fail = (error: { message?: string } | null) => { if (error) throw new Error(error.message || 'Falha ao acessar o Supabase.'); };
const dateValue = (v: unknown) => typeof v === 'string' ? v : v ? new Date(String(v)).toISOString() : new Date().toISOString();
const profilePrivate = (r: Row): UsuarioPrivado => ({ id:r.id,nome:r.nome,email:r.email,telefone:r.telefone,dataNascimento:r.data_nascimento,tipo:r.tipo,descricao:r.descricao||'',categorias:r.categorias||[],fotoUrl:r.foto_url||'',mediaAvaliacoes:Number(r.media_avaliacoes||0),totalAvaliacoes:r.total_avaliacoes||0,totalConcluidos:r.total_concluidos||0,criadoEm:dateValue(r.created_at) as any,atualizadoEm:dateValue(r.updated_at) as any });
const profilePublic = (r: Row): UsuarioPublico => ({ id:r.id,nome:r.nome,tipo:r.tipo,descricao:r.descricao||'',categorias:r.categorias||[],fotoUrl:r.foto_url||'',mediaAvaliacoes:Number(r.media_avaliacoes||0),totalAvaliacoes:r.total_avaliacoes||0,totalConcluidos:r.total_concluidos||0,criadoEm:dateValue(r.created_at) as any,atualizadoEm:dateValue(r.updated_at) as any });
const requestFromRow = (r: Row): Chamado => ({ id:r.id,clienteId:r.cliente_id,clienteNome:r.cliente_nome,titulo:r.titulo,descricao:r.descricao,categoria:r.categoria,localidade:r.localidade,bairro:r.bairro,valorEstimado:r.valor_estimado===null?null:Number(r.valor_estimado),status:r.status,prestadorContratadoId:r.prestador_contratado_id,prestadorContratadoNome:r.prestador_contratado_nome,propostaAceitaId:r.proposta_aceita_id,valorContratado:r.valor_contratado===null?null:Number(r.valor_contratado),avaliado:Boolean(r.avaliado),historico:(r.historico||[]) as HistoricoChamado[],criadoEm:dateValue(r.created_at) as any,atualizadoEm:dateValue(r.updated_at) as any });
const proposalFromRow = (r: Row): Proposta => ({ id:r.id,chamadoId:r.chamado_id,chamadoTitulo:r.chamado_titulo,clienteId:r.cliente_id,prestadorId:r.prestador_id,prestadorNome:r.prestador_nome,valor:Number(r.valor),descricao:r.descricao,prazo:r.prazo,status:r.status,criadoEm:dateValue(r.created_at) as any,atualizadoEm:dateValue(r.updated_at) as any });
const reviewFromRow = (r: Row): Avaliacao => ({ id:r.id,chamadoId:r.chamado_id,chamadoTitulo:r.chamado_titulo,clienteId:r.cliente_id,clienteNome:r.cliente_nome,prestadorId:r.prestador_id,nota:r.nota,comentario:r.comentario,criadoEm:dateValue(r.created_at) as any });
const sortNewest = <T extends { criadoEm: any }>(a:T,b:T) => new Date(b.criadoEm).getTime()-new Date(a.criadoEm).getTime();
async function rpc(name:string,args:Row={}) { const {data,error}=await supabase.rpc(name,args); fail(error); return data; }
function watch(table:string, filter:string|undefined, refresh:()=>Promise<void>):Unsubscribe {
 let channel:RealtimeChannel = supabase.channel(`reparoja-${table}-${filter||'all'}-${Math.random()}`).on('postgres_changes',{event:'*',schema:'public',table,...(filter?{filter}:{})},()=>{void refresh();}).subscribe();
 void refresh();
 return ()=>{void supabase.removeChannel(channel);};
}
async function rows(table:string, column:string, value:string) { const {data,error}=await supabase.from(table).select('*').eq(column,value); fail(error); return data||[]; }

export async function buscarUsuarioPrivado(uid:string):Promise<UsuarioPrivado|null>{const {data,error}=await supabase.from('profiles_private').select('*').eq('id',uid).maybeSingle();fail(error);return data?profilePrivate(data):null;}
export async function buscarUsuarioPublico(uid:string):Promise<UsuarioPublico|null>{const {data,error}=await supabase.from('profiles_public').select('*').eq('id',uid).maybeSingle();fail(error);return data?profilePublic(data):null;}
export async function criarPerfilInicial(params:{uid:string;nome:string;email:string;telefone:string;dataNascimento:string;tipo:TipoUsuario;descricao?:string;categorias?:CategoriaServico[];fotoUrl?:string}):Promise<void>{
 const {dados}=await apiValidacao.validarCadastro({nome:params.nome,email:params.email,telefone:params.telefone,dataNascimento:params.dataNascimento,tipo:params.tipo,descricao:params.descricao||'',categorias:params.categorias||[]});
 const {error}=await supabase.rpc('create_own_profile',{p_nome:dados.nome,p_telefone:dados.telefone,p_data_nascimento:dados.dataNascimento,p_tipo:dados.tipo,p_descricao:dados.descricao,p_categorias:dados.categorias,p_foto_url:params.fotoUrl||''});fail(error);
}
export async function atualizarPerfilUsuario(params:{uid:string;nome:string;telefone:string;descricao:string;fotoUrl:string;categorias:CategoriaServico[]}):Promise<void>{
 const {dados}=await apiValidacao.validarPerfil(params);
 const {error}=await supabase.rpc('update_own_profile',{p_nome:dados.nome,p_telefone:dados.telefone,p_descricao:dados.descricao,p_categorias:dados.categorias,p_foto_url:dados.fotoUrl});fail(error);
}
export async function criarChamado(params:{clienteId:string;clienteNome:string;titulo:string;descricao:string;categoria:CategoriaServico;localidade:string;bairro:string;valorEstimado:number|null}):Promise<string>{
 const {dados}=await apiValidacao.validarChamado(params);
 const historico=[{status:'ABERTO',alteradoPor:params.clienteId,alteradoPorNome:params.clienteNome,observacao:'Chamado publicado pelo cliente.',em:new Date().toISOString()}];
 const {data,error}=await supabase.from('service_requests').insert({cliente_id:params.clienteId,cliente_nome:params.clienteNome,titulo:dados.titulo,descricao:dados.descricao,categoria:dados.categoria,localidade:dados.localidade,bairro:dados.bairro,valor_estimado:dados.valorEstimado,status:'ABERTO',historico}).select('id').single();fail(error);if(!data)throw new Error('Não foi possível criar o registro.');return data.id;
}
export async function editarChamado(params:{chamadoId:string;titulo:string;descricao:string;categoria:CategoriaServico;localidade:string;bairro:string;valorEstimado:number|null}):Promise<void>{
 const {dados}=await apiValidacao.validarChamado(params);await rpc('update_service_request_details',{p_request_id:params.chamadoId,p_titulo:dados.titulo,p_descricao:dados.descricao,p_categoria:dados.categoria,p_localidade:dados.localidade,p_bairro:dados.bairro,p_valor_estimado:dados.valorEstimado});
}
export async function cancelarChamado(chamado:Chamado,_clienteNome:string):Promise<void>{await apiValidacao.validarTransicao({statusAtual:chamado.status,novoStatus:'CANCELADO',papel:'CLIENTE'});await rpc('transition_service_request',{p_request_id:chamado.id,p_new_status:'CANCELADO'});}
export async function enviarProposta(params:{chamado:Chamado;prestadorId:string;prestadorNome:string;valor:number;descricao:string;prazo:string}):Promise<string>{
 const {dados}=await apiValidacao.validarProposta({valor:params.valor,descricao:params.descricao,prazo:params.prazo});
 const {data,error}=await supabase.from('proposals').insert({chamado_id:params.chamado.id,chamado_titulo:params.chamado.titulo,cliente_id:params.chamado.clienteId,prestador_id:params.prestadorId,prestador_nome:params.prestadorNome,valor:dados.valor,descricao:dados.descricao,prazo:dados.prazo,status:'PENDENTE'}).select('id').single();fail(error);return data.id;
}
export async function aceitarProposta(params:{chamado:Chamado;propostaAceita:Proposta;cliente:UsuarioPrivado}):Promise<void>{await apiValidacao.validarTransicao({statusAtual:params.chamado.status,novoStatus:'CONTRATADO',papel:'CLIENTE'});await rpc('accept_proposal',{p_proposal_id:params.propostaAceita.id});}
export async function rejeitarProposta(propostaId:string):Promise<void>{await rpc('respond_to_proposal',{p_proposal_id:propostaId,p_status:'REJEITADA'});}
export async function cancelarPropostaPendente(propostaId:string):Promise<void>{await rpc('respond_to_proposal',{p_proposal_id:propostaId,p_status:'CANCELADA'});}
export async function iniciarServico(chamado:Chamado,_prestador:UsuarioPrivado):Promise<void>{await apiValidacao.validarTransicao({statusAtual:chamado.status,novoStatus:'EM_ANDAMENTO',papel:'PRESTADOR'});await rpc('transition_service_request',{p_request_id:chamado.id,p_new_status:'EM_ANDAMENTO'});}
export async function compartilharContatoPrestador(chamadoId:string,prestador:UsuarioPrivado):Promise<void>{const {error}=await supabase.from('request_contacts').upsert({chamado_id:chamadoId,user_id:prestador.id,nome:prestador.nome,telefone:prestador.telefone},{onConflict:'chamado_id,user_id'});fail(error);}
export async function concluirServico(chamado:Chamado,_cliente:UsuarioPrivado):Promise<void>{await apiValidacao.validarTransicao({statusAtual:chamado.status,novoStatus:'CONCLUIDO',papel:'CLIENTE'});await rpc('transition_service_request',{p_request_id:chamado.id,p_new_status:'CONCLUIDO'});}
export async function enviarAvaliacao(params:{chamado:Chamado;cliente:UsuarioPrivado;nota:number;comentario:string}):Promise<void>{const {dados}=await apiValidacao.validarAvaliacao({nota:params.nota,comentario:params.comentario});await rpc('submit_service_review',{p_request_id:params.chamado.id,p_nota:dados.nota,p_comentario:dados.comentario});}

export function observarChamadoPorId(id:string,callback:(v:Chamado|null)=>void):Unsubscribe{return watch('service_requests',`id=eq.${id}`,async()=>{const {data,error}=await supabase.from('service_requests').select('*').eq('id',id).maybeSingle();if(error)console.error(error);callback(data?requestFromRow(data):null);});}
export function observarChamadosCliente(id:string,callback:(v:Chamado[])=>void):Unsubscribe{return watch('service_requests',`cliente_id=eq.${id}`,async()=>{const d=await rows('service_requests','cliente_id',id);callback(d.map(requestFromRow).sort(sortNewest));});}
export function observarChamadosDisponiveis(callback:(v:Chamado[])=>void):Unsubscribe{return watch('service_requests',undefined,async()=>{const {data,error}=await supabase.from('service_requests').select('*').in('status',['ABERTO','EM_NEGOCIACAO']);if(error)console.error(error);callback((data||[]).map(requestFromRow).sort(sortNewest));});}
export function observarChamadosPrestador(id:string,callback:(v:Chamado[])=>void):Unsubscribe{return watch('service_requests',`prestador_contratado_id=eq.${id}`,async()=>{const d=await rows('service_requests','prestador_contratado_id',id);callback(d.map(requestFromRow).sort(sortNewest));});}
export function observarPropostasCliente(id:string,callback:(v:Proposta[])=>void):Unsubscribe{return watch('proposals',`cliente_id=eq.${id}`,async()=>{const d=await rows('proposals','cliente_id',id);callback(d.map(proposalFromRow).sort(sortNewest));});}
export function observarPropostasPrestador(id:string,callback:(v:Proposta[])=>void):Unsubscribe{return watch('proposals',`prestador_id=eq.${id}`,async()=>{const d=await rows('proposals','prestador_id',id);callback(d.map(proposalFromRow).sort(sortNewest));});}
export function observarAvaliacoesPrestador(id:string,callback:(v:Avaliacao[])=>void):Unsubscribe{return watch('reviews',`prestador_id=eq.${id}`,async()=>{const d=await rows('reviews','prestador_id',id);callback(d.map(reviewFromRow).sort(sortNewest));});}
export function observarContatosChamado(id:string,callback:(v:ChamadoContato[])=>void):Unsubscribe{return watch('request_contacts',`chamado_id=eq.${id}`,async()=>{const d=await rows('request_contacts','chamado_id',id);callback(d.map((r:Row)=>({id:r.id,userId:r.user_id,nome:r.nome,telefone:r.telefone,atualizadoEm:dateValue(r.updated_at) as any})));});}
export async function listarPrestadoresPublicos():Promise<UsuarioPublico[]>{const {data,error}=await supabase.from('profiles_public').select('*').eq('tipo','PRESTADOR');fail(error);return(data||[]).map(profilePublic);}
export async function gerarChamadosDemonstracaoCliente(clienteId:string,clienteNome:string):Promise<number>{
 const exemplos=[['Troca de disjuntor e revisão do quadro elétrico','Disjuntor do chuveiro está desarmando após 5 minutos de uso. Preciso de eletricista para avaliar fiação, conexões e substituir o disjuntor caso necessário.','Elétrica','Campolim',240],['Reparo de vazamento no sifão e registro da cozinha','Há um gotejamento constante embaixo da pia da cozinha e o registro geral está duro para fechar. Necessário vedação e possível troca do reparo.','Hidráulica','Trujillo',180],['Pintura completa de sala e corredor (38 m²)','Apartamento no terceiro andar com paredes em tinta acrílica fosca. Precisa de correção de pequenos furos de quadro, lixamento leve e duas demãos na cor branco gelo.','Pintura','Wanel Ville',750],['Formatação e upgrade de SSD em notebook','Notebook está muito lento para atividades escolares e planilhas. Preciso de backup dos documentos, instalação de SSD NVMe (já comprado) e sistema atualizado.','Informática','Éden',150]] as const;
 const {data:auth}=await supabase.auth.getUser();if(auth.user?.id!==clienteId)throw new Error('Acesso não autorizado.');
 const {error}=await supabase.from('service_requests').insert(exemplos.map(([titulo,descricao,categoria,bairro,valor])=>({cliente_id:clienteId,cliente_nome:clienteNome,titulo,descricao,categoria,bairro,localidade:'Sorocaba - SP',valor_estimado:valor,status:'ABERTO',historico:[{status:'ABERTO',alteradoPor:clienteId,alteradoPorNome:clienteNome,observacao:'Chamado de demonstração criado pelo cliente autenticado.',em:new Date().toISOString()}]})));fail(error);return exemplos.length;
}
