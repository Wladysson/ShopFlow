
/**
 * Comportamento da página inicial do ShopFlow.
 * Camada: frontend / páginas.
 */

import { apiGet } from '../api.js'
import { formatarMoeda } from '../formatadores.js'
import {
  exibirCarregamento,
  exibirEstadoErro,
  exibirEstadoVazio,
} from '../estado-tela.js'

const ENDPOINTS = {
  categorias: '/categorias',
  produtos: '/produtos',
}

const SELETORES = {
  categorias: ['#lista-categorias', '#categorias-lista', '#categorias'],
  produtos: ['#lista-produtos', '#produtos-lista', '#produtos'],
  pesquisa: ['#campo-pesquisa', '#pesquisa', '#buscar-produto'],
}

let produtosCarregados = []
let categoriaSelecionada = null

document.addEventListener('DOMContentLoaded', inicializarPagina)

/**
 * Inicializa os elementos e carrega os dados da página inicial.
 * @returns {Promise<void>}
 */
async function inicializarPagina() {
  atualizarAno()
  configurarPesquisa()

  const listaCategorias = obterElemento(SELETORES.categorias)
  const listaProdutos = obterElemento(SELETORES.produtos)

  if (!listaProdutos) {
    console.error('Elemento da lista de produtos não encontrado.')
    return
  }

  exibirCarregamento(listaProdutos, 'Carregando produtos...')

  if (listaCategorias) {
    exibirCarregamento(listaCategorias, 'Carregando categorias...')
  }

  const resultados = await Promise.allSettled([
    carregarCategorias(),
    carregarProdutos(),
  ])

  if (resultados[0].status === 'rejected') {
    console.error('Erro ao carregar categorias:', resultados[0].reason)

    if (listaCategorias) {
      exibirEstadoErro(listaCategorias, 'Não foi possível carregar as categorias.')
    }
  }

  if (resultados[1].status === 'rejected') {
    console.error('Erro ao carregar produtos:', resultados[1].reason)
    exibirEstadoErro(listaProdutos, 'Não foi possível carregar os produtos.')
  }
}

/**
 * Busca as categorias disponíveis na API e exibe na página.
 * @returns {Promise<void>}
 */
async function carregarCategorias() {
  const container = obterElemento(SELETORES.categorias)

  if (!container) {
    return
  }

  const resposta = await apiGet(ENDPOINTS.categorias)
  const categorias = normalizarLista(resposta, 'categorias')

  if (categorias.length === 0) {
    exibirEstadoVazio(container, 'Nenhuma categoria disponível.')
    return
  }

  renderizarCategorias(container, categorias)
}

/**
 * Busca os produtos disponíveis na API e exibe na página.
 * @returns {Promise<void>}
 */
async function carregarProdutos() {
  const container = obterElemento(SELETORES.produtos)

  if (!container) {
    return
  }

  const resposta = await apiGet(ENDPOINTS.produtos)
  const produtos = normalizarLista(resposta, 'produtos')

  produtosCarregados = produtos.filter((produto) => produtoAtivo(produto))

  if (produtosCarregados.length === 0) {
    exibirEstadoVazio(container, 'Nenhum produto disponível no momento.')
    return
  }

  renderizarProdutos(produtosCarregados)
}

/**
 * Renderiza os cards das categorias.
 * @param {HTMLElement} container
 * @param {Array<object>} categorias
 * @returns {void}
 */
function renderizarCategorias(container, categorias) {
  const fragmento = document.createDocumentFragment()

  categorias.forEach((categoria) => {
    const id = categoria.id
    const nome = categoria.nome

    if (!id || !nome) {
      return
    }

    const botao = document.createElement('button')
    botao.type = 'button'
    botao.className = 'categoria-card'
    botao.textContent = nome
    botao.dataset.categoriaId = id

    botao.addEventListener('click', () => {
      selecionarCategoria(id, botao)
    })

    fragmento.appendChild(botao)
  })

  container.replaceChildren(fragmento)
}

/**
 * Renderiza os cards dos produtos.
 * @param {Array<object>} produtos
 * @returns {void}
 */
function renderizarProdutos(produtos) {
  const container = obterElemento(SELETORES.produtos)

  if (!container) {
    return
  }

  if (produtos.length === 0) {
    exibirEstadoVazio(container, 'Nenhum produto encontrado.')
    return
  }

  const fragmento = document.createDocumentFragment()

  produtos.forEach((produto) => {
    fragmento.appendChild(criarCardProduto(produto))
  })

  container.replaceChildren(fragmento)
}

/**
 * Cria o elemento visual de um produto.
 * @param {object} produto
 * @returns {HTMLElement}
 */
function criarCardProduto(produto) {
  const card = document.createElement('article')
  card.className = 'produto-card'

  const link = document.createElement('a')
  link.className = 'produto-card__link'
  link.href = `/produto.html?id=${encodeURIComponent(produto.id)}`

  const imagemUrl = produto.imagemUrl ?? produto.imagem_url

  if (imagemUrl) {
    const imagem = document.createElement('img')
    imagem.className = 'produto-card__imagem'
    imagem.src = imagemUrl
    imagem.alt = produto.nome ?? 'Imagem do produto'
    imagem.loading = 'lazy'

    link.appendChild(imagem)
  }

  const nome = document.createElement('h3')
  nome.className = 'produto-card__nome'
  nome.textContent = produto.nome ?? 'Produto sem nome'

  const preco = document.createElement('p')
  preco.className = 'produto-card__preco'
  preco.textContent = formatarMoeda(Number(produto.preco))

  link.append(nome, preco)
  card.appendChild(link)

  return card
}

/**
 * Filtra os produtos pela categoria selecionada.
 * @param {number|string} categoriaId
 * @param {HTMLElement} botaoSelecionado
 * @returns {void}
 */
function selecionarCategoria(categoriaId, botaoSelecionado) {
  const mesmaCategoria = String(categoriaSelecionada) === String(categoriaId)

  categoriaSelecionada = mesmaCategoria ? null : categoriaId

  document.querySelectorAll('[data-categoria-id]').forEach((botao) => {
    const selecionado =
      !mesmaCategoria && String(botao.dataset.categoriaId) === String(categoriaId)

    botao.classList.toggle('categoria-card--selecionada', selecionado)
    botao.setAttribute('aria-pressed', String(selecionado))
  })

  if (mesmaCategoria) {
    botaoSelecionado?.setAttribute('aria-pressed', 'false')
  }

  aplicarFiltros()
}

/**
 * Configura a pesquisa de produtos.
 * @returns {void}
 */
function configurarPesquisa() {
  const campo = obterElemento(SELETORES.pesquisa)

  if (!campo) {
    return
  }

  campo.addEventListener('input', aplicarFiltros)
}

/**
 * Aplica os filtros de categoria e pesquisa aos produtos carregados.
 * @returns {void}
 */
function aplicarFiltros() {
  const campoPesquisa = obterElemento(SELETORES.pesquisa)
  const termo = campoPesquisa?.value.trim().toLocaleLowerCase('pt-BR') ?? ''

  const filtrados = produtosCarregados.filter((produto) => {
    const nome = String(produto.nome ?? '').toLocaleLowerCase('pt-BR')
    const descricao = String(produto.descricao ?? '').toLocaleLowerCase('pt-BR')
    const correspondePesquisa = nome.includes(termo) || descricao.includes(termo)

    const produtoCategoriaId =
      produto.categoriaId ?? produto.categoria_id ?? produto.categoria?.id

    const correspondeCategoria =
      categoriaSelecionada === null ||
      String(produtoCategoriaId) === String(categoriaSelecionada)

    return correspondePesquisa && correspondeCategoria
  })

  renderizarProdutos(filtrados)
}

/**
 * Verifica se o produto está ativo e disponível para exibição.
 * @param {object} produto
 * @returns {boolean}
 */
function produtoAtivo(produto) {
  const status = String(produto.status ?? '').toUpperCase()

  if (status) {
    return status === 'ACTIVE'
  }

  return produto.ativo !== false
}

/**
 * Normaliza respostas da API que podem conter listas em propriedades diferentes.
 * @param {object|Array} resposta
 * @param {string} propriedade
 * @returns {Array<object>}
 */
function normalizarLista(resposta, propriedade) {
  if (Array.isArray(resposta)) {
    return resposta
  }

  if (Array.isArray(resposta?.[propriedade])) {
    return resposta[propriedade]
  }

  if (Array.isArray(resposta?.dados)) {
    return resposta.dados
  }

  if (Array.isArray(resposta?.data)) {
    return resposta.data
  }

  return []
}

/**
 * Procura o primeiro elemento existente entre os seletores informados.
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

/**
 * Atualiza o ano exibido no rodapé, caso exista o elemento.
 * @returns {void}
 */
function atualizarAno() {
  const elemento = document.querySelector('#ano-atual')

  if (elemento) {
    elemento.textContent = new Date().getFullYear()
  }
}
