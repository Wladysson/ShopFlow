
/*
 * Arquivo: api.js
 * Camada: apresentação (frontend)
 * Objetivo: centralizar as requisições HTTP ao backend e padronizar respostas e erros.
 */

const API_BASE_URL = '/api/v1';

/**
 Executa uma requisição HTTP à API, incluindo o token JWT quando disponível.
@param {string} caminho - Caminho do endpoint relativo à API.
@param {Object} [opcoes={}] - Configurações adicionais da requisição Fetch.
@returns {Promise<Object|null>} Dados retornados pela API ou null em respostas sem conteúdo.
@throws {Error} Quando a API retorna erro HTTP ou a resposta não pode ser interpretada.
 */
export async function apiFetch(caminho, opcoes = {}) {
  const token = localStorage.getItem('shopflow_token');

  const cabecalhos = new Headers(opcoes.headers ?? {});

  if (!cabecalhos.has('Accept')) {
    cabecalhos.set('Accept', 'application/json');
  }

  if (opcoes.body && !(opcoes.body instanceof FormData)) {
    cabecalhos.set('Content-Type', 'application/json');
  }

  if (token) {
    cabecalhos.set('Authorization', `Bearer ${token}`);
  }

  const resposta = await fetch(`${API_BASE_URL}${caminho}`, {
    ...opcoes,
    headers: cabecalhos,
  });

  if (resposta.status === 204) {
    return null;
  }

  const tipoConteudo = resposta.headers.get('Content-Type') ?? '';

  let dados = null;

  if (tipoConteudo.includes('application/json')) {
    try {
      dados = await resposta.json();
    } catch {
      throw new Error('A API retornou uma resposta JSON inválida.');
    }
  } else {
    dados = await resposta.text();
  }

  if (!resposta.ok) {
    const mensagem =
      dados && typeof dados === 'object' && typeof dados.message === 'string'
        ? dados.message
        : `A requisição falhou com o status ${resposta.status}.`;

    if (resposta.status === 401) {
      window.dispatchEvent(new CustomEvent('shopflow:unauthorized'));
    }

    const erro = new Error(mensagem);

    erro.status = resposta.status;
    erro.dados = dados;

    throw erro;
  }

  return dados;
}

/**
 * Realiza uma requisição GET para consultar recursos da API.
 *
 * @param {string} caminho - Caminho do endpoint.
 * @param {Object} [opcoes={}] - Configurações adicionais da requisição.
 * @returns {Promise<Object|null>} Dados retornados pela API.
 * @throws {Error} Quando a requisição falha.
 */
export function apiGet(caminho, opcoes = {}) {
  return apiFetch(caminho, {
    ...opcoes,
    method: 'GET',
  });
}

/**
 * Realiza uma requisição POST para criar recursos ou executar operações.
 *
 * @param {string} caminho - Caminho do endpoint.
 * @param {Object} [dados={}] - Corpo JSON da requisição.
 * @param {Object} [opcoes={}] - Configurações adicionais da requisição.
 * @returns {Promise<Object|null>} Dados retornados pela API.
 * @throws {Error} Quando a requisição falha.
 */
export function apiPost(caminho, dados = {}, opcoes = {}) {
  return apiFetch(caminho, {
    ...opcoes,
    method: 'POST',
    body: JSON.stringify(dados),
  });
}

/**
 * Realiza uma requisição PUT para substituir ou atualizar recursos.
 *
 * @param {string} caminho - Caminho do endpoint.
 * @param {Object} [dados={}] - Corpo JSON da requisição.
 * @param {Object} [opcoes={}] - Configurações adicionais da requisição.
 * @returns {Promise<Object|null>} Dados retornados pela API.
 * @throws {Error} Quando a requisição falha.
 */
export function apiPut(caminho, dados = {}, opcoes = {}) {
  return apiFetch(caminho, {
    ...opcoes,
    method: 'PUT',
    body: JSON.stringify(dados),
  });
}

/**
 * Realiza uma requisição PATCH para atualizar parcialmente recursos.
 *
 * @param {string} caminho - Caminho do endpoint.
 * @param {Object} [dados={}] - Corpo JSON da requisição.
 * @param {Object} [opcoes={}] - Configurações adicionais da requisição.
 * @returns {Promise<Object|null>} Dados retornados pela API.
 * @throws {Error} Quando a requisição falha.
 */
export function apiPatch(caminho, dados = {}, opcoes = {}) {
  return apiFetch(caminho, {
    ...opcoes,
    method: 'PATCH',
    body: JSON.stringify(dados),
  });
}

/**
 * Realiza uma requisição DELETE para remover recursos.
 *
 * @param {string} caminho - Caminho do endpoint.
 * @param {Object} [opcoes={}] - Configurações adicionais da requisição.
 * @returns {Promise<Object|null>} Dados retornados pela API ou null em respostas 204.
 * @throws {Error} Quando a requisição falha.
 */
export function apiDelete(caminho, opcoes = {}) {
  return apiFetch(caminho, {
    ...opcoes,
    method: 'DELETE',
  });
}
