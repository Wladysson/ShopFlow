
/**
 * Comportamento da página do carrinho de compras.
 * Camada: frontend / páginas.
 */

import {
  obterCarrinho,
  atualizarQuantidade,
  removerProduto,
  calcularSubtotal,
  calcularQuantidadeTotal,
  carrinhoVazio,
} from '../carrinho.js'
import { formatarMoeda } from '../formatadores.js'
import { notificarErro, notificarSucesso } from '../notificacoes.js'
import { exibirEstadoVazio } from '../estado-tela.js'
import { validarQuantidade } from '../validacoes.js'

const SELETORES = {
  itens: ['#itens-carrinho', '#lista-carrinho', '#carrinho-itens'],
  subtotal: ['#subtotal', '#carrinho-subtotal'],
  frete: ['#frete', '#carrinho-frete'],
  total: ['#total', '#carrinho-total'],
  quantidade: ['#quantidade-total', '#carrinho-quantidade'],
  finalizar: ['#finalizar-compra', '[data-finalizar-compra]'],
}

const VALOR_FRETE = 0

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
    const botao = evento.target.closest('[data-acao]')

    if (!botao || !container.contains(botao)) {
      return
    }

    const produtoId = botao.dataset.produtoId
    const acao = botao.dataset.acao

    if (!produtoId) {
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
    const campo = evento.target.closest('[data-quantidade-produto]')

    if (!campo || !container.contains(campo)) {
      return
    }

    definirQuantidade(campo.dataset.quantidadeProduto, campo.value)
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
    atualizarBotaoFinalizar(false)
    return
  }

  const fragmento = document.createDocumentFragment()

  itens.forEach((item) => {
    fragmento.appendChild(criarItem(item))
  })

  container.replaceChildren(fragmento)

  atualizarResumo()
  atualizarBotaoFinalizar(true)
}

/**
 * Cria o elemento visual de um item do carrinho.
 * @param {object} item
 * @returns {HTMLElement}
 */
function criarItem(item) {
  const artigo = document.createElement('article')
  artigo.className = 'carrinho-item'

  const imagemUrl = item.imagemUrl

  if (imagemUrl) {
    const imagem = document.createElement('img')
    imagem.className = 'carrinho-item__imagem'
    imagem.src = imagemUrl
    imagem.alt = item.nome
    imagem.loading = 'lazy'

    artigo.appendChild(imagem)
  }

  const detalhes = document.createElement('div')
  detalhes.className = 'carrinho-item__detalhes'

  const nome = document.createElement('h3')
  nome.className = 'carrinho-item__nome'
  nome.textContent = item.nome

  const preco = document.createElement('p')
  preco.className = 'carrinho-item__preco'
  preco.textContent = formatarMoeda(Number(item.preco))

  detalhes.append(nome, preco)

  const controles = document.createElement('div')
  controles.className = 'carrinho-item__controles'

  const diminuir = criarBotao('−', 'diminuir', item.produtoId, 'Diminuir quantidade')

  const quantidade = document.createElement('input')
  quantidade.type = 'number'
  quantidade.className = 'carrinho-item__quantidade'
  quantidade.min = '1'
  quantidade.max = String(item.estoque)
  quantidade.value = String(item.quantidade)
  quantidade.dataset.quantidadeProduto = item.produtoId
  quantidade.setAttribute('aria-label', `Quantidade de ${item.nome}`)

  const aumentar = criarBotao('+', 'aumentar', item.produtoId, 'Aumentar quantidade')

  diminuir.disabled = item.quantidade <= 1
  aumentar.disabled = item.quantidade >= item.estoque

  const remover = criarBotao('Remover', 'remover', item.produtoId, 'Remover produto')
  remover.className = 'carrinho-item__remover'

  controles.append(diminuir, quantidade, aumentar, remover)

  const totalItem = document.createElement('p')
  totalItem.className = 'carrinho-item__total'
  totalItem.textContent = formatarMoeda(Number(item.preco) * item.quantidade)

  artigo.append(detalhes, controles, totalItem)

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
  botao.dataset.produtoId = produtoId
  botao.setAttribute('aria-label', descricao)

  return botao
}

/**
 * Altera a quantidade de um item.
 * @param {number|string} produtoId
 * @param {number} variacao
 * @returns {void}
 */
function alterarQuantidade(produtoId, variacao) {
  const item = obterCarrinho().find(
    (produto) => String(produto.produtoId) === String(produtoId),
  )

  if (!item) {
    return
  }

  definirQuantidade(produtoId, item.quantidade + variacao)
}

/**
 * Define uma nova quantidade para um item.
 * @param {number|string} produtoId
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
    renderizarCarrinho()
  } catch (erro) {
    notificarErro(erro.message || 'Não foi possível atualizar a quantidade.')
    renderizarCarrinho()
  }
}

/**
 * Remove um produto do carrinho.
 * @param {number|string} produtoId
 * @returns {void}
 */
function removerItem(produtoId) {
  removerProduto(produtoId)
  notificarSucesso('Produto removido do carrinho.')
  renderizarCarrinho()
}

/**
 * Atualiza subtotal, frete, total e quantidade de produtos.
 * @returns {void}
 */
function atualizarResumo() {
  const subtotal = calcularSubtotal()
  const frete = subtotal > 0 ? VALOR_FRETE : 0
  const total = subtotal + frete

  definirTexto(SELETORES.subtotal, formatarMoeda(subtotal))
  definirTexto(SELETORES.frete, frete === 0 ? 'Grátis' : formatarMoeda(frete))
  definirTexto(SELETORES.total, formatarMoeda(total))
  definirTexto(SELETORES.quantidade, String(calcularQuantidadeTotal()))
}

/**
 * Atualiza a disponibilidade do botão de finalização.
 * @param {boolean} habilitado
 * @returns {void}
 */
function atualizarBotaoFinalizar(habilitado) {
  const botao = obterElemento(SELETORES.finalizar)

  if (botao) {
    botao.disabled = !habilitado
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
