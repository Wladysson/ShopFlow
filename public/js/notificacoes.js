/**
 * Notificações visuais reutilizáveis da aplicação ShopFlow.
 * Camada: frontend / utilitários.
 */

const CLASSES_NOTIFICACAO = {
  sucesso: 'notificacao--sucesso',
  erro: 'notificacao--erro',
  aviso: 'notificacao--aviso',
  info: 'notificacao--info',
}

const TEMPO_PADRAO = 4000

/**
 * Cria e exibe uma notificação na interface.
 * @param {string} mensagem
 * @param {'sucesso'|'erro'|'aviso'|'info'} tipo
 * @param {number} duracao
 * @returns {HTMLElement|null}
 */
export function notificar(mensagem, tipo = 'info', duracao = TEMPO_PADRAO) {
  if (typeof mensagem !== 'string' || !mensagem.trim()) {
    return null
  }

  const tipoValido = Object.hasOwn(CLASSES_NOTIFICACAO, tipo)
    ? tipo
    : 'info'

  const container = obterContainer()
  const notificacao = document.createElement('div')

  notificacao.className = `notificacao ${CLASSES_NOTIFICACAO[tipoValido]}`
  notificacao.setAttribute('role', tipoValido === 'erro' ? 'alert' : 'status')
  notificacao.setAttribute('aria-live', tipoValido === 'erro' ? 'assertive' : 'polite')

  const texto = document.createElement('span')
  texto.className = 'notificacao__mensagem'
  texto.textContent = mensagem.trim()

  const botaoFechar = document.createElement('button')
  botaoFechar.className = 'notificacao__fechar'
  botaoFechar.type = 'button'
  botaoFechar.setAttribute('aria-label', 'Fechar notificação')
  botaoFechar.textContent = '×'

  botaoFechar.addEventListener('click', () => {
    removerNotificacao(notificacao)
  })

  notificacao.append(texto, botaoFechar)
  container.appendChild(notificacao)

  if (Number.isFinite(duracao) && duracao > 0) {
    window.setTimeout(() => {
      removerNotificacao(notificacao)
    }, duracao)
  }

  return notificacao
}

/**
 * Obtém ou cria o container das notificações.
 * @returns {HTMLElement}
 */
function obterContainer() {
  let container = document.querySelector('.notificacoes-container')

  if (!container) {
    container = document.createElement('div')
    container.className = 'notificacoes-container'
    container.setAttribute('aria-label', 'Notificações')
    container.setAttribute('aria-relevant', 'additions')
    document.body.appendChild(container)
  }

  return container
}

/**
 * Remove uma notificação da interface.
 * @param {HTMLElement} notificacao
 * @returns {void}
 */
function removerNotificacao(notificacao) {
  if (!notificacao?.isConnected) {
    return
  }

  notificacao.classList.add('notificacao--saindo')

  window.setTimeout(() => {
    notificacao.remove()
  }, 200)
}

/**
 * Exibe uma notificação de sucesso.
 * @param {string} mensagem
 * @param {number} duracao
 * @returns {HTMLElement|null}
 */
export function notificarSucesso(mensagem, duracao = TEMPO_PADRAO) {
  return notificar(mensagem, 'sucesso', duracao)
}

/**
 * Exibe uma notificação de erro.
 * @param {string} mensagem
 * @param {number} duracao
 * @returns {HTMLElement|null}
 */
export function notificarErro(mensagem, duracao = TEMPO_PADRAO) {
  return notificar(mensagem, 'erro', duracao)
}

/**
 * Exibe uma notificação de aviso.
 * @param {string} mensagem
 * @param {number} duracao
 * @returns {HTMLElement|null}
 */
export function notificarAviso(mensagem, duracao = TEMPO_PADRAO) {
  return notificar(mensagem, 'aviso', duracao)
}

/**
 * Exibe uma notificação informativa.
 * @param {string} mensagem
 * @param {number} duracao
 * @returns {HTMLElement|null}
 */
export function notificarInfo(mensagem, duracao = TEMPO_PADRAO) {
  return notificar(mensagem, 'info', duracao)
}
