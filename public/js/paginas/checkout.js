/**
 * Comportamento da página de finalização da compra.
 * Camada: frontend / páginas.
 */

import { apiPost } from '../api.js'
import { exigirAutenticacao } from '../auth.js'
import {
  obterCarrinho,
  calcularSubtotal,
  limparCarrinho,
  carrinhoVazio,
} from '../carrinho.js'
import { formatarMoeda } from '../formatadores.js'
import { notificarErro, notificarSucesso } from '../notificacoes.js'
import {
  exibirEstadoVazio,
  exibirCarregamento,
} from '../estado-tela.js'
import {
  validarCampoObrigatorio,
  validarCEP,
  validarEstado,
} from '../validacoes.js'

const SELETORES = {
  formulario: ['#formulario-checkout', '#checkout-form'],
  resumo: ['#resumo-checkout', '#checkout-resumo'],
  subtotal: ['#subtotal', '#checkout-subtotal'],
  frete: ['#frete', '#checkout-frete'],
  total: ['#total', '#checkout-total'],
  finalizar: ['#finalizar-pedido', '[data-finalizar-pedido]'],
}

const VALOR_FRETE = 0

let enviandoPedido = false

document.addEventListener('DOMContentLoaded', inicializarPagina)

/**
 * Inicializa a página de checkout e verifica a sessão do usuário.
 * @returns {Promise<void>}
 */
async function inicializarPagina() {
  if (carrinhoVazio()) {
    const resumo = obterElemento(SELETORES.resumo)

    if (resumo) {
      exibirEstadoVazio(resumo, 'Seu carrinho está vazio.')
    }

    bloquearFormulario()
    return
  }

  try {
    await exigirAutenticacao()
  } catch (erro) {
    console.error('Falha ao verificar autenticação:', erro)
    notificarErro('Faça login para continuar com a compra.')
    window.location.href = '/login.html'
    return
  }

  renderizarResumo()
  configurarFormulario()
}

/**
 * Apresenta os itens e valores da compra.
 * @returns {void}
 */
function renderizarResumo() {
  const container = obterElemento(SELETORES.resumo)

  if (!container) {
    return
  }

  const itens = obterCarrinho()

  if (itens.length === 0) {
    exibirEstadoVazio(container, 'Seu carrinho está vazio.')
    bloquearFormulario()
    return
  }

  const fragmento = document.createDocumentFragment()

  itens.forEach((item) => {
    const linha = document.createElement('div')
    linha.className = 'checkout-item'

    const nome = document.createElement('span')
    nome.className = 'checkout-item__nome'
    nome.textContent = `${item.nome} (${item.quantidade}x)`

    const totalItem = document.createElement('span')
    totalItem.className = 'checkout-item__total'
    totalItem.textContent = formatarMoeda(Number(item.preco) * item.quantidade)

    linha.append(nome, totalItem)
    fragmento.appendChild(linha)
  })

  container.replaceChildren(fragmento)

  const subtotal = calcularSubtotal()
  const frete = subtotal > 0 ? VALOR_FRETE : 0

  definirTexto(SELETORES.subtotal, formatarMoeda(subtotal))
  definirTexto(SELETORES.frete, frete === 0 ? 'Grátis' : formatarMoeda(frete))
  definirTexto(SELETORES.total, formatarMoeda(subtotal + frete))
}

/**
 * Configura o envio do formulário de checkout.
 * @returns {void}
 */
function configurarFormulario() {
  const formulario = obterElemento(SELETORES.formulario)

  if (!formulario) {
    console.error('Formulário de checkout não encontrado.')
    return
  }

  formulario.addEventListener('submit', finalizarCompra)
}

/**
 * Valida os dados, registra o endereço e cria o pedido.
 * @param {SubmitEvent} evento
 * @returns {Promise<void>}
 */
async function finalizarCompra(evento) {
  evento.preventDefault()

  if (enviandoPedido) {
    return
  }

  const formulario = obterElemento(SELETORES.formulario)

  if (!formulario) {
    return
  }

  if (!formulario.reportValidity()) {
    return
  }

  if (carrinhoVazio()) {
    notificarErro('Seu carrinho está vazio.')
    bloquearFormulario()
    return
  }

  const endereco = obterDadosEndereco(formulario)
  const erroValidacao = validarEndereco(endereco)

  if (erroValidacao) {
    notificarErro(erroValidacao)
    return
  }

  enviandoPedido = true
  atualizarBotaoEnvio(true)

  try {
    const enderecoCriado = await apiPost('/enderecos', endereco)
    const enderecoId =
      enderecoCriado?.endereco?.id ??
      enderecoCriado?.dados?.id ??
      enderecoCriado?.id

    if (!enderecoId) {
      throw new Error('Não foi possível identificar o endereço cadastrado.')
    }

    const itens = obterCarrinho().map((item) => ({
      produtoId: item.produtoId,
      quantidade: item.quantidade,
    }))

    const resposta = await apiPost('/pedidos', {
      enderecoId,
      itens,
    })

    const pedido = resposta?.pedido ?? resposta?.dados ?? resposta
    const pedidoId = pedido?.id

    if (!pedidoId) {
      throw new Error('O pedido foi criado, mas não foi possível identificar seu número.')
    }

    limparCarrinho()
    notificarSucesso('Pedido realizado com sucesso!')

    window.location.href = `/pedido.html?id=${encodeURIComponent(pedidoId)}`
  } catch (erro) {
    console.error('Erro ao finalizar compra:', erro)
    notificarErro(erro.message || 'Não foi possível finalizar sua compra.')
  } finally {
    enviandoPedido = false
    atualizarBotaoEnvio(false)
  }
}

/**
 * Obtém os dados de endereço enviados pelo formulário.
 * @param {HTMLFormElement} formulario
 * @returns {object}
 */
function obterDadosEndereco(formulario) {
  const dados = new FormData(formulario)

  return {
    cep: String(dados.get('cep') ?? '').trim(),
    logradouro: String(dados.get('logradouro') ?? '').trim(),
    numero: String(dados.get('numero') ?? '').trim(),
    complemento: String(dados.get('complemento') ?? '').trim(),
    bairro: String(dados.get('bairro') ?? '').trim(),
    cidade: String(dados.get('cidade') ?? '').trim(),
    estado: String(dados.get('estado') ?? '').trim().toUpperCase(),
  }
}

/**
 * Verifica se os dados de endereço são válidos.
 * @param {object} endereco
 * @returns {string|null}
 */
function validarEndereco(endereco) {
  const camposObrigatorios = [
    ['CEP', endereco.cep],
    ['logradouro', endereco.logradouro],
    ['número', endereco.numero],
    ['bairro', endereco.bairro],
    ['cidade', endereco.cidade],
    ['estado', endereco.estado],
  ]

  for (const [nome, valor] of camposObrigatorios) {
    if (!validarCampoObrigatorio(valor)) {
      return `Informe o ${nome} do endereço.`
    }
  }

  if (!validarCEP(endereco.cep)) {
    return 'Informe um CEP válido.'
  }

  if (!validarEstado(endereco.estado)) {
    return 'Selecione um estado brasileiro válido.'
  }

  return null
}

/**
 * Atualiza o estado do botão durante o envio.
 * @param {boolean} desabilitado
 * @returns {void}
 */
function atualizarBotaoEnvio(desabilitado) {
  const botao =
    obterElemento(SELETORES.finalizar) ??
    obterElemento(SELETORES.formulario)?.querySelector('[type="submit"]')

  if (!botao) {
    return
  }

  botao.disabled = desabilitado
  botao.textContent = desabilitado ? 'Finalizando...' : 'Finalizar pedido'
}

/**
 * Desabilita o formulário quando não existe compra para finalizar.
 * @returns {void}
 */
function bloquearFormulario() {
  const formulario = obterElemento(SELETORES.formulario)

  if (!formulario) {
    return
  }

  formulario.querySelectorAll('input, select, textarea, button').forEach((campo) => {
    campo.disabled = true
  })
}

/**
 * Define o texto do primeiro elemento encontrado.
 * @param {string[]} seletores
 * @param {string} texto
 * @returns {void}
 */
function definirTexto(seletores, texto) {
  const elemento = obterElemento(seletores)

  if (elemento) {
    elemento.textContent = texto
  }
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
