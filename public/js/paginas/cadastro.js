
/**
 * Comportamento da página de cadastro de clientes.
 * Camada: frontend / páginas.
 */

import { cadastro } from '../auth.js'
import { notificarErro, notificarSucesso } from '../notificacoes.js'
import {
  validarCampoObrigatorio,
  validarEmail,
  validarSenha,
  validarConfirmacaoSenha,
} from '../validacoes.js'

const SELETORES = {
  formulario: ['#formulario-cadastro', '#cadastro-form'],
  nome: ['#nome'],
  email: ['#email'],
  senha: ['#senha'],
  confirmacao: ['#confirmar-senha', '#confirmacao-senha'],
  botao: ['#btn-cadastro', '[type="submit"]'],
}

document.addEventListener('DOMContentLoaded', inicializarPagina)

/**
 * Inicializa os eventos do formulário de cadastro.
 * @returns {void}
 */
function inicializarPagina() {
  const formulario = obterElemento(SELETORES.formulario)

  if (!formulario) {
    console.error('Formulário de cadastro não encontrado.')
    return
  }

  formulario.addEventListener('submit', realizarCadastro)
}

/**
 * Valida os dados e registra um novo cliente.
 * @param {SubmitEvent} evento
 * @returns {Promise<void>}
 */
async function realizarCadastro(evento) {
  evento.preventDefault()

  const formulario = obterElemento(SELETORES.formulario)

  if (!formulario?.reportValidity()) {
    return
  }

  const dados = obterDadosCadastro()

  const erroValidacao = validarDadosCadastro(dados)

  if (erroValidacao) {
    notificarErro(erroValidacao)
    return
  }

  atualizarBotao(true)

  try {
    await cadastro({
      nome: dados.nome,
      email: dados.email,
      senha: dados.senha,
    })

    notificarSucesso('Cadastro realizado com sucesso. Faça login para continuar.')

    window.setTimeout(() => {
      window.location.href = '/login.html'
    }, 1200)
  } catch (erro) {
    console.error('Erro ao realizar cadastro:', erro)
    notificarErro(erro.message || 'Não foi possível realizar o cadastro.')
  } finally {
    atualizarBotao(false)
  }
}

/**
 * Obtém os dados preenchidos no formulário.
 * @returns {{nome: string, email: string, senha: string, confirmacao: string}}
 */
function obterDadosCadastro() {
  return {
    nome: obterElemento(SELETORES.nome)?.value.trim() ?? '',
    email: obterElemento(SELETORES.email)?.value.trim() ?? '',
    senha: obterElemento(SELETORES.senha)?.value ?? '',
    confirmacao: obterElemento(SELETORES.confirmacao)?.value ?? '',
  }
}

/**
 * Valida os dados informados para o cadastro.
 * @param {object} dados
 * @returns {string|null}
 */
function validarDadosCadastro(dados) {
  if (!validarCampoObrigatorio(dados.nome)) {
    return 'Informe seu nome.'
  }

  if (!validarEmail(dados.email)) {
    return 'Informe um endereço de e-mail válido.'
  }

  if (!validarSenha(dados.senha)) {
    return 'A senha deve possuir pelo menos oito caracteres.'
  }

  if (!validarConfirmacaoSenha(dados.senha, dados.confirmacao)) {
    return 'As senhas informadas não correspondem.'
  }

  return null
}

/**
 * Atualiza o estado visual do botão de cadastro.
 * @param {boolean} carregando
 * @returns {void}
 */
function atualizarBotao(carregando) {
  const botao = obterElemento(SELETORES.botao)

  if (!botao) {
    return
  }

  botao.disabled = carregando
  botao.textContent = carregando ? 'Cadastrando...' : 'Criar conta'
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
