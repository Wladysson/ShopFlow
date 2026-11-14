/**
 * Controle dos estados visuais das páginas do ShopFlow.
 * Camada: frontend / utilitários.
 */

const ESTADOS = {
  carregando: 'carregando',
  vazio: 'vazio',
  erro: 'erro',
  sucesso: 'sucesso',
}

/**
 * Atualiza o estado visual de um elemento.
 * @param {HTMLElement|string} elemento
 * @param {string} estado
 * @returns {HTMLElement|null}
 */
export function definirEstado(elemento, estado) {
  const alvo = obterElemento(elemento)

  if (!alvo || !Object.hasOwn(ESTADOS, estado)) {
    return null
  }

  Object.values(ESTADOS).forEach((classe) => {
    alvo.classList.remove(`estado--${classe}`)
  })

  alvo.classList.add(`estado--${estado}`)
  alvo.dataset.estado = estado

  return alvo
}

/**
 * Exibe um indicador de carregamento em um elemento.
 * @param {HTMLElement|string} elemento
 * @param {string} mensagem
 * @returns {HTMLElement|null}
 */
export function exibirCarregamento(elemento, mensagem = 'Carregando...') {
  const alvo = obterElemento(elemento)

  if (!alvo) {
    return null
  }

  definirEstado(alvo, 'carregando')
  alvo.setAttribute('aria-busy', 'true')
  alvo.replaceChildren(criarMensagem(mensagem, 'estado__mensagem'))

  return alvo
}

/**
 * Exibe uma mensagem quando não existem dados disponíveis.
 * @param {HTMLElement|string} elemento
 * @param {string} mensagem
 * @returns {HTMLElement|null}
 */
export function exibirEstadoVazio(elemento, mensagem = 'Nenhum registro encontrado.') {
  const alvo = obterElemento(elemento)

  if (!alvo) {
    return null
  }

  definirEstado(alvo, 'vazio')
  alvo.removeAttribute('aria-busy')
  alvo.replaceChildren(criarMensagem(mensagem, 'estado__mensagem'))

  return alvo
}

/**
 * Exibe uma mensagem de erro em um elemento.
 * @param {HTMLElement|string} elemento
 * @param {string} mensagem
 * @returns {HTMLElement|null}
 */
export function exibirEstadoErro(elemento, mensagem = 'Não foi possível carregar os dados.') {
  const alvo = obterElemento(elemento)

  if (!alvo) {
    return null
  }

  definirEstado(alvo, 'erro')
  alvo.removeAttribute('aria-busy')
  alvo.replaceChildren(criarMensagem(mensagem, 'estado__mensagem'))

  return alvo
}

/**
 * Remove o estado visual e limpa o indicador de carregamento.
 * @param {HTMLElement|string} elemento
 * @returns {HTMLElement|null}
 */
export function limparEstado(elemento) {
  const alvo = obterElemento(elemento)

  if (!alvo) {
    return null
  }

  Object.values(ESTADOS).forEach((estado) => {
    alvo.classList.remove(`estado--${estado}`)
  })

  delete alvo.dataset.estado
  alvo.removeAttribute('aria-busy')

  return alvo
}

/**
 * Marca um elemento como carregado com sucesso.
 * @param {HTMLElement|string} elemento
 * @returns {HTMLElement|null}
 */
export function definirEstadoSucesso(elemento) {
  const alvo = obterElemento(elemento)

  if (!alvo) {
    return null
  }

  limparEstado(alvo)
  definirEstado(alvo, 'sucesso')

  return alvo
}

/**
 * Resolve um elemento a partir de uma referência ou seletor CSS.
 * @param {HTMLElement|string} elemento
 * @returns {HTMLElement|null}
 */
function obterElemento(elemento) {
  if (elemento instanceof HTMLElement) {
    return elemento
  }

  if (typeof elemento !== 'string' || !elemento.trim()) {
    return null
  }

  return document.querySelector(elemento)
}

/**
 * Cria um elemento de mensagem sem interpretar HTML externo.
 * @param {string} mensagem
 * @param {string} classe
 * @returns {HTMLParagraphElement}
 */
function criarMensagem(mensagem, classe) {
  const paragrafo = document.createElement('p')

  paragrafo.className = classe
  paragrafo.textContent = mensagem

  return paragrafo
}
