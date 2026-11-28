
/*
 * Arquivo: carrinho.js
 * Camada: apresentação (frontend)
 * Objetivo: gerenciar os itens do carrinho e seus cálculos no navegador.
 */

const CHAVE_CARRINHO = 'shopflow_carrinho'

/**
 * Recupera os itens armazenados no carrinho.
 *
 * @returns {Array<Object>} Lista de itens do carrinho.
 */
export function obterCarrinho() {
  const carrinhoArmazenado = localStorage.getItem(CHAVE_CARRINHO)

  if (!carrinhoArmazenado) {
    return []
  }

  try {
    const carrinho = JSON.parse(carrinhoArmazenado)

    if (!Array.isArray(carrinho)) {
      limparCarrinho()
      return []
    }

    return carrinho
  } catch {
    limparCarrinho()
    return []
  }
}

/**
 * Persiste os itens do carrinho no navegador.
 *
 * @param {Array<Object>} itens - Itens que serão armazenados.
 * @returns {void}
 */
export function salvarCarrinho(itens) {
  if (!Array.isArray(itens)) {
    throw new Error('O carrinho deve ser uma lista de itens.')
  }

  localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(itens))
  window.dispatchEvent(new CustomEvent('shopflow:carrinho-atualizado'))
}

/**
 * Adiciona um produto ao carrinho ou incrementa sua quantidade.
 *
 * @param {Object} produto - Produto que será adicionado.
 * @param {number} quantidade - Quantidade desejada.
 * @returns {Array<Object>} Carrinho atualizado.
 * @throws {Error} Quando os dados do produto ou a quantidade são inválidos.
 */
export function adicionarProduto(produto, quantidade = 1) {
  if (!produto || !Number.isInteger(produto.id)) {
    throw new Error('Produto inválido.')
  }

  if (!Number.isInteger(quantidade) || quantidade <= 0) {
    throw new Error('A quantidade deve ser um número inteiro positivo.')
  }

  if (produto.status !== 'ACTIVE') {
    throw new Error('Este produto não está disponível para compra.')
  }

  if (!Number.isFinite(produto.preco) || produto.preco < 0) {
    throw new Error('O preço do produto é inválido.')
  }

  const carrinho = obterCarrinho()
  const itemExistente = carrinho.find(
    (item) => item.produtoId === produto.id,
  )

  const quantidadeAtual = itemExistente ? itemExistente.quantidade : 0
  const novaQuantidade = quantidadeAtual + quantidade

  if (
    Number.isInteger(produto.estoque) &&
    novaQuantidade > produto.estoque
  ) {
    throw new Error('A quantidade solicitada excede o estoque disponível.')
  }

  if (itemExistente) {
    itemExistente.quantidade = novaQuantidade
    itemExistente.nome = produto.nome
    itemExistente.preco = produto.preco
    itemExistente.imagemUrl = produto.imagemUrl ?? null
    itemExistente.estoque = produto.estoque
  } else {
    carrinho.push({
      produtoId: produto.id,
      nome: produto.nome,
      preco: produto.preco,
      imagemUrl: produto.imagemUrl ?? null,
      quantidade,
      estoque: produto.estoque,
    })
  }

  salvarCarrinho(carrinho)

  return carrinho
}

/**
 * Atualiza a quantidade de um produto existente no carrinho.
 *
 * @param {number} produtoId - Identificador do produto.
 * @param {number} quantidade - Nova quantidade.
 * @returns {Array<Object>} Carrinho atualizado.
 * @throws {Error} Quando o produto não existe ou a quantidade é inválida.
 */
export function atualizarQuantidade(produtoId, quantidade) {
  if (!Number.isInteger(produtoId)) {
    throw new Error('Identificador do produto inválido.')
  }

  if (!Number.isInteger(quantidade) || quantidade <= 0) {
    throw new Error('A quantidade deve ser um número inteiro positivo.')
  }

  const carrinho = obterCarrinho()
  const item = carrinho.find(
    (produto) => produto.produtoId === produtoId,
  )

  if (!item) {
    throw new Error('Produto não encontrado no carrinho.')
  }

  if (
    Number.isInteger(item.estoque) &&
    quantidade > item.estoque
  ) {
    throw new Error('A quantidade solicitada excede o estoque disponível.')
  }

  item.quantidade = quantidade

  salvarCarrinho(carrinho)

  return carrinho
}

/**
 * Remove um produto do carrinho.
 *
 * @param {number} produtoId - Identificador do produto.
 * @returns {Array<Object>} Carrinho atualizado.
 */
export function removerProduto(produtoId) {
  const carrinho = obterCarrinho()

  const carrinhoAtualizado = carrinho.filter(
    (item) => item.produtoId !== produtoId,
  )

  salvarCarrinho(carrinhoAtualizado)

  return carrinhoAtualizado
}

/**
 * Remove todos os produtos do carrinho.
 *
 * @returns {void}
 */
export function limparCarrinho() {
  localStorage.removeItem(CHAVE_CARRINHO)
  window.dispatchEvent(new CustomEvent('shopflow:carrinho-atualizado'))
}

/**
 * Calcula o subtotal de todos os itens do carrinho.
 *
 * @returns {number} Valor total dos produtos, sem frete.
 */
export function calcularSubtotal() {
  return obterCarrinho().reduce(
    (subtotal, item) =>
      subtotal + Number(item.preco) * Number(item.quantidade),
    0,
  )
}

/**
 * Calcula a quantidade total de unidades no carrinho.
 *
 * @returns {number} Quantidade total de unidades.
 */
export function calcularQuantidadeTotal() {
  return obterCarrinho().reduce(
    (total, item) => total + item.quantidade,
    0,
  )
}

/**
 * Verifica se o carrinho não possui produtos.
 *
 * @returns {boolean} true quando o carrinho está vazio.
 */
export function carrinhoVazio() {
  return obterCarrinho().length === 0
}

/**
 * Busca um produto específico no carrinho.
 *
 * @param {number} produtoId - Identificador do produto.
 * @returns {Object|null} Item encontrado ou null.
 */
export function buscarItem(produtoId) {
  return (
    obterCarrinho().find(
      (item) => item.produtoId === produtoId,
    ) ?? null
  )
}
