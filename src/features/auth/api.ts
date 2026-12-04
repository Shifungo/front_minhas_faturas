import { api, expectOk } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

/** Usuário resolvido pela API a partir do token (`GET /api/eu`). */
export type UsuarioAtual = components['schemas']['RespostaUsuario']

/** Resposta do emissor de token de desenvolvimento. */
export type TokenDev = components['schemas']['RespostaToken']

/** Corpo aceito por `POST /api/auth/dev-token`. */
export type RequisicaoToken = components['schemas']['RequisicaoTokenDev']

/** Corpo aceito por `POST /api/auth/login`. */
export type RequisicaoLogin = components['schemas']['RequisicaoLogin']

/** Primeira chamada após autenticar; define o usuário da sessão. */
export async function obterUsuarioAtual(): Promise<UsuarioAtual> {
  return expectOk(await api.GET('/api/eu'))
}

/**
 * Emite um JWT de desenvolvimento. O endpoint só existe no ambiente
 * `Development` da API (`docs/08-frontend.md` §5.3).
 */
export async function emitirTokenDev(requisicao: RequisicaoToken): Promise<TokenDev> {
  return expectOk(await api.POST('/api/auth/dev-token', { body: requisicao }))
}

/**
 * Autentica com e-mail e senha (`POST /api/auth/login`). É o caminho de entrada
 * em produção: disponível em todos os ambientes e limitado a 5 tentativas por
 * minuto por IP (HTTP 429 ao exceder).
 */
export async function entrarComSenha(requisicao: RequisicaoLogin): Promise<TokenDev> {
  return expectOk(await api.POST('/api/auth/login', { body: requisicao }))
}

/** Encerra a sessão removendo o cookie `HttpOnly` no servidor (`POST /api/auth/logout`). */
export async function encerrarSessao(): Promise<void> {
  await api.POST('/api/auth/logout')
}
