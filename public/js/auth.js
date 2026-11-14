/*
 * Arquivo: auth.js
 * Camada: apresentação (frontend)
 * Objetivo: centralizar o gerenciamento da autenticação e da sessão do usuário.
 */

import { apiGet, apiPost } from './api.js';

const CHAVE_TOKEN = 'shopflow_token';
const CHAVE_USUARIO = 'shopflow_usuario';

/**
 * Retorna o token JWT armazenado no navegador.
 *
 * @returns {string|null} Token de autenticação ou null se não existir.
 */
export function obterToken() {
  return localStorage.getItem(CHAVE_TOKEN);
}

/**
 * Retorna os dados do usuário armazenados na sessão do navegador.
 *
 * @returns {Object|null} Dados do usuário ou null se não estiver autenticado.
 */
export function obterUsuario() {
  const usuarioArmazenado = localStorage.getItem(CHAVE_USUARIO);

  if (!usuarioArmazenado) {
    return null;
  }

  try {
    return JSON.parse(usuarioArmazenado);
  } catch {
    limparSessao();
    return null;
  }
}

/**
 * Verifica se existe um token JWT armazenado.
 *
 * @returns {boolean} true quando existe token, caso contrário false.
 */
export function estaAutenticado() {
  return Boolean(obterToken());
}

/**
 * Verifica se o usuário armazenado possui papel de administrador.
 *
 * @returns {boolean} true quando o papel é ADMIN.
 */
export function ehAdministrador() {
  const usuario = obterUsuario();

  return usuario?.papel === 'ADMIN';
}

/**
 * Persiste o token JWT e os dados do usuário após autenticação.
 *
 * @param {string} token - Token JWT recebido da API.
 * @param {Object} usuario - Dados básicos do usuário autenticado.
 * @returns {void}
 */
export function salvarSessao(token, usuario) {
  if (!token || typeof token !== 'string') {
    throw new Error('Token de autenticação inválido.');
  }

  if (!usuario || typeof usuario !== 'object') {
    throw new Error('Dados do usuário inválidos.');
  }

  localStorage.setItem(CHAVE_TOKEN, token);
  localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
}

/**
 * Remove os dados locais de autenticação.
 *
 * @returns {void}
 */
export function limparSessao() {
  localStorage.removeItem(CHAVE_TOKEN);
  localStorage.removeItem(CHAVE_USUARIO);
}

/**
 * Autentica um usuário utilizando e-mail e senha.
 *
 * @param {Object} credenciais - Dados de acesso do usuário.
 * @param {string} credenciais.email - E-mail cadastrado.
 * @param {string} credenciais.senha - Senha informada.
 * @returns {Promise<Object>} Dados do usuário autenticado.
 * @throws {Error} Quando as credenciais são inválidas ou a API falha.
 */
export async function login({ email, senha }) {
  const resposta = await apiPost('/auth/login', {
    email,
    senha,
  });

  const token = resposta?.token;
  const usuario = resposta?.usuario;

  if (!token || !usuario) {
    throw new Error('A API não retornou os dados necessários para autenticação.');
  }

  salvarSessao(token, usuario);

  return usuario;
}

/**
 * Registra um novo cliente na aplicação.
 *
 * O papel do usuário não é enviado pelo frontend: a API deve atribuir
 * CUSTOMER automaticamente para impedir cadastro público de administradores.
 *
 * @param {Object} dadosCadastro - Dados do novo cliente.
 * @param {string} dadosCadastro.nome - Nome completo.
 * @param {string} dadosCadastro.email - E-mail do cliente.
 * @param {string} dadosCadastro.senha - Senha escolhida.
 * @returns {Promise<Object>} Dados retornados pela API após o cadastro.
 * @throws {Error} Quando os dados são inválidos ou o cadastro falha.
 */
export async function cadastro({ nome, email, senha }) {
  return apiPost('/auth/register', {
    nome,
    email,
    senha,
  });
}

/**
 * Consulta os dados atuais do usuário autenticado na API.
 *
 * @returns {Promise<Object>} Dados atualizados do usuário.
 * @throws {Error} Quando não existe sessão válida ou a API falha.
 */
export async function consultarSessao() {
  const resposta = await apiGet('/auth/me');
  const usuario = resposta?.usuario ?? resposta;

  if (!usuario || typeof usuario !== 'object') {
    throw new Error('Não foi possível consultar a sessão do usuário.');
  }

  localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));

  return usuario;
}

/**
 * Encerra a sessão do usuário na API e remove os dados locais.
 *
 * Os dados locais são removidos mesmo se a API não estiver disponível,
 * evitando que o navegador continue utilizando uma sessão já encerrada pelo usuário.
 *
 * @returns {Promise<void>}
 */
export async function logout() {
  try {
    if (estaAutenticado()) {
      await apiPost('/auth/logout');
    }
  } finally {
    limparSessao();
  }
}

/**
 * Exige uma sessão autenticada e consulta os dados atualizados do usuário.
 *
 * @returns {Promise<Object>} Dados do usuário autenticado.
 * @throws {Error} Quando a sessão não existe ou não é mais válida.
 */
export async function exigirAutenticacao() {
  if (!estaAutenticado()) {
    throw new Error('É necessário estar autenticado para acessar esta página.');
  }

  try {
    return await consultarSessao();
  } catch (erro) {
    limparSessao();
    throw erro;
  }
}

/**
 * Exige que o usuário autenticado possua papel ADMIN.
 *
 * A verificação no frontend melhora a navegação, mas a autorização real
 * precisa ser aplicada pelo backend em todos os endpoints administrativos.
 *
 * @returns {Promise<Object>} Dados do administrador autenticado.
 * @throws {Error} Quando o usuário não é administrador ou a sessão é inválida.
 */
export async function exigirAdministrador() {
  const usuario = await exigirAutenticacao();

  if (usuario.papel !== 'ADMIN') {
    throw new Error('Acesso restrito a administradores.');
  }

  return usuario;
}

// Trata sessões expiradas ou tokens rejeitados pela API.
window.addEventListener('shopflow:unauthorized', () => {
  limparSessao();
});
