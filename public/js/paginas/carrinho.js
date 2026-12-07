
/**
 * Comportamento da página do carrinho de compras.
 * Camada: frontend / páginas.
 */

import {
  obterCarrinho,
  atualizarQuantidade,
  removerProduto,
  limparCarrinho,
  calcularSubtotal,
  carrinhoVazio,
} from '../carrinho.js'
import { formatarMoeda } from '../formatadores.js'
import { notificarErro, notificarSucesso } from '../notificacoes.js'
import { exibirEstadoVazio } from '../estado-tela.js'
import { validarQuantidade } from '../validacoes.js'

const SELETORES = {
  itens: ['#lista-carrinho'],
  subtotal: ['#subtotal-carrinho'],
  frete: ['#frete-carrinho'],
  total: ['#total-carrinho'],
  finalizar: ['#finalizar-compra'],
  limpar: ['#limpar-carrinho'],
}

const TEXTO_FRETE = 'Calculado no checkout'

document.addEventListener('DOMContentLoaded', inicializarPagina)

/**
 * Inicializa a página do carrinho.
 * @returns {void}
 */
function inicializarPagina() {
  configurarEventos()
  renderizarCarrinho()

  window.addEventListener('shopflow:carrinho-atualizado', renderizarCarrinho)
}

/**
 * Configura os eventos dos controles do carrinho.
 * @returns {void}
 */
function configurarEventos() {
  const container = obterElemento(SELETORES.itens)

  container?.addEventListener('click', (evento) => {
    const botao = evento.target.closest?.('[data-acao]')

    if (!botao || !container.contains(botao)) {
      return
    }

    const produtoId = Number(botao.dataset.produtoId)
    const acao = botao.dataset.acao

    if (!Number.isInteger(produtoId)) {
      return
    }

    if (acao === 'remover') {
      removerItem(produtoId)
    }

    if (acao === 'aumentar') {
      alterarQuantidade(produtoId, 1)
    }

    if (acao === 'diminuir') {
      alterarQuantidade(produtoId, -1)
    }
  })

  container?.addEventListener('change', (evento) => {
    const campo = evento.target.closest?.('[data-quantidade-produto]')

    if (!campo || !container.contains(campo)) {
      return
    }

    definirQuantidade(
      Number(campo.dataset.quantidadeProduto),
      campo.value,
    )
  })

  const botaoLimpar = obterElemento(SELETORES.limpar)

  botaoLimpar?.addEventListener('click', () => {
    if (carrinhoVazio()) {
      return
    }

    limparCarrinho()
    notificarSucesso('Carrinho limpo com sucesso.')
  })

  const botaoFinalizar = obterElemento(SELETORES.finalizar)

  botaoFinalizar?.addEventListener('click', () => {
    if (carrinhoVazio()) {
      notificarErro('Adicione produtos antes de finalizar a compra.')
      return
    }

    window.location.href = '/checkout.html'
  })
}

/**
 * Renderiza os itens e os valores do carrinho.
 * @returns {void}
 */
function renderizarCarrinho() {
  const container = obterElemento(SELETORES.itens)

  if (!container) {
    return
  }

  const itens = obterCarrinho()

  if (itens.length === 0) {
    exibirEstadoVazio(container, 'Seu carrinho está vazio.')
    atualizarResumo()
    atualizarBotoes(false)
    return
  }

  const fragmento = document.createDocumentFragment()

  itens.forEach((item) => {
    fragmento.appendChild(criarItem(item))
  })

  container.replaceChildren(fragmento)

  atualizarResumo()
  atualizarBotoes(true)
}

/**
 * Cria o elemento visual de um item do carrinho.
 * @param {Object} item
 * @returns {HTMLElement}
 */
function criarItem(item) {
  const artigo = document.createElement('article')
  artigo.className = 'item-carrinho'

  const imagemContainer = document.createElement('div')
  imagemContainer.className = 'item-carrinho-imagem'

  if (item.imagemUrl) {
    const imagem = document.createElement('img')
    imagem.src = item.imagemUrl
    imagem.alt = item.nome
    imagem.loading = 'lazy'

    imagemContainer.appendChild(imagem)
  }

  const detalhes = document.createElement('div')
  detalhes.className = 'item-carrinho-detalhes'

  const nome = document.createElement('h3')
  nome.textContent = item.nome

  const preco = document.createElement('p')
  preco.textContent = `Preço unitário: ${formatarMoeda(Number(item.preco))}`

  detalhes.append(nome, preco)

  const acoes = document.createElement('div')
  acoes.className = 'item-carrinho-acoes'

  const diminuir = criarBotao(
    '−',
    'diminuir',
    item.produtoId,
    'Diminuir quantidade',
  )

  diminuir.disabled = item.quantidade <= 1

  const quantidade = document.createElement('input')
  quantidade.type = 'number'
  quantidade.className = 'item-carrinho-quantidade'
  quantidade.min = '1'
  quantidade.value = String(item.quantidade)
  quantidade.dataset.quantidadeProduto = item.produtoId
  quantidade.setAttribute('aria-label', `Quantidade de ${item.nome}`)

  if (Number.isInteger(item.estoque)) {
    quantidade.max = String(item.estoque)
  }

  const aumentar = criarBotao(
    '+',
    'aumentar',
    item.produtoId,
    'Aumentar quantidade',
  )

  aumentar.disabled =
    Number.isInteger(item.estoque) &&
    item.quantidade >= item.estoque

  const subtotal = document.createElement('p')
  subtotal.className = 'item-carrinho-subtotal'
  subtotal.textContent = formatarMoeda(
    Number(item.preco) * Number(item.quantidade),
  )

  const remover = criarBotao(
    'Remover',
    'remover',
    item.produtoId,
    `Remover ${item.nome} do carrinho`,
  )

  remover.className = 'botao-texto'

  acoes.append(diminuir, quantidade, aumentar, subtotal, remover)

  artigo.append(imagemContainer, detalhes, acoes)

  return artigo
}

/**
 * Cria um botão de ação para um item do carrinho.
 * @param {string} texto
 * @param {string} acao
 * @param {number|string} produtoId
 * @param {string} descricao
 * @returns {HTMLButtonElement}
 */
function criarBotao(texto, acao, produtoId, descricao) {
  const botao = document.createElement('button')

  botao.type = 'button'
  botao.textContent = texto
  botao.dataset.acao = acao
  botao.dataset.produtoId = String(produtoId)
  botao.setAttribute('aria-label', descricao)

  return botao
}

/**
 * Altera a quantidade de um item.
 * @param {number} produtoId
 * @param {number} variacao
 * @returns {void}
 */
function alterarQuantidade(produtoId, variacao) {
  const item = obterCarrinho().find(
    (produto) => produto.produtoId === produtoId,
  )

  if (!item) {
    return
  }

  definirQuantidade(produtoId, item.quantidade + variacao)
}

/**
 * Define uma nova quantidade para um item.
 * @param {number} produtoId
 * @param {number|string} quantidade
 * @returns {void}
 */
function definirQuantidade(produtoId, quantidade) {
  const valor = Number(quantidade)

  if (!validarQuantidade(valor)) {
    notificarErro('Informe uma quantidade inteira maior que zero.')
    renderizarCarrinho()
    return
  }

  try {
    atualizarQuantidade(produtoId, valor)
  } catch (erro) {
    notificarErro(erro.message || 'Não foi possível atualizar a quantidade.')
    renderizarCarrinho()
  }
}

/**
 * Remove um produto do carrinho.
 * @param {number} produtoId
 * @returns {void}
 */
function removerItem(produtoId) {
  try {
    removerProduto(produtoId)
    notificarSucesso('Produto removido do carrinho.')
  } catch (erro) {
    notificarErro(erro.message || 'Não foi possível remover o produto.')
  }
}

/**
 * Atualiza subtotal, frete e total estimado.
 * @returns {void}
 */
function atualizarResumo() {
  const subtotal = calcularSubtotal()

  definirTexto(SELETORES.subtotal, formatarMoeda(subtotal))
  definirTexto(SELETORES.frete, TEXTO_FRETE)
  definirTexto(SELETORES.total, formatarMoeda(subtotal))
}

/**
 * Atualiza a disponibilidade dos botões.
 * @param {boolean} habilitado
 * @returns {void}
 */
function atualizarBotoes(habilitado) {
  const botaoFinalizar = obterElemento(SELETORES.finalizar)
  const botaoLimpar = obterElemento(SELETORES.limpar)

  if (botaoFinalizar) {
    botaoFinalizar.disabled = !habilitado
  }

  if (botaoLimpar) {
    botaoLimpar.disabled = !habilitado
  }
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
