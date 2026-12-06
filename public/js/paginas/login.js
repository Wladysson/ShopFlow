
/**
 * Comportamento da página de login.
 * Camada: frontend / páginas.
 */

import { login, obterUsuario } from '../auth.js'
import { notificarErro } from '../notificacoes.js'
import { validarEmail, validarCampoObrigatorio } from '../validacoes.js'

const SELETORES = {
  formulario: ['#formulario-login', '#login-form'],
  email: ['#email'],
  senha: ['#senha'],
  botao: ['#btn-login', '[type="submit"]'],
}

document.addEventListener('DOMContentLoaded', inicializarPagina)

/**
 * Inicializa os eventos do formulário de login.
 * @returns {void}
 */
function inicializarPagina() {
  const formulario = obterElemento(SELETORES.formulario)

  if (!formulario) {
    console.error('Formulário de login não encontrado.')
    return
  }

  formulario.addEventListener('submit', realizarLogin)
}

/**
 * Valida os campos e realiza a autenticação.
 * @param {SubmitEvent} evento
 * @returns {Promise<void>}
 */
async function realizarLogin(evento) {
  evento.preventDefault()

  const formulario = obterElemento(SELETORES.formulario)
  const email = obterElemento(SELETORES.email)?.value.trim()
  const senha = obterElemento(SELETORES.senha)?.value

  if (!formulario?.reportValidity()) {
    return
  }

  if (!validarCampoObrigatorio(email) || !validarEmail(email)) {
    notificarErro('Informe um endereço de e-mail válido.')
    return
  }

  if (!validarCampoObrigatorio(senha)) {
    notificarErro('Informe sua senha.')
    return
  }

  atualizarBotao(true)

  try {
    await login({ email, senha })

    const usuario = obterUsuario()

    if (usuario?.papel === 'ADMIN' || usuario?.role === 'ADMIN') {
      window.location.href = '/admin/index.html'
      return
    }

    window.location.href = '/'
  } catch (erro) {
    console.error('Erro ao realizar login:', erro)
    notificarErro(erro.message || 'Não foi possível realizar o login.')
  } finally {
    atualizarBotao(false)
  }
}

/**
 * Atualiza o estado visual do botão de login.
 * @param {boolean} carregando
 * @returns {void}
 */
function atualizarBotao(carregando) {
  const botao = obterElemento(SELETORES.botao)

  if (!botao) {
    return
  }

  botao.disabled = carregando
  botao.textContent = carregando ? 'Entrando...' : 'Entrar'
}

/**
 * Procura o primeiro elemento existente entre os seletores.
 * @param {string[]} seletores
 * @returns {HTMLElement|null}
 */
function obterElemento(seletores) {
  for (const seletor of seletores) {
    const elemento = document.querySelector(seletor)

    if (elemento) {
      return elemento
    }
  }

  return null
}
