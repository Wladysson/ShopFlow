
/**
 * Comportamento da página de detalhes do produto.
 * Camada: frontend / páginas.
 */

import { apiGet } from '../api.js'
import { adicionarProduto } from '../carrinho.js'
import { formatarMoeda } from '../formatadores.js'
import { notificarErro, notificarSucesso } from '../notificacoes.js'
import {
  exibirCarregamento,
  exibirEstadoErro,
} from '../estado-tela.js'
import { validarQuantidade } from '../validacoes.js'

const SELETORES = {
  container: '#detalhe-produto',
  breadcrumb: '#breadcrumb-produto',
  contadorCarrinho: '#contador-carrinho',
}

let produtoAtual = null

document.addEventListener('DOMContentLoaded', inicializarPagina)

/**
 * Inicializa a página e carrega o produto solicitado.
 * @returns {Promise<void>}
 */
async function inicializarPagina() {
  const container = document.querySelector(SELETORES.container)
  const produtoId = new URLSearchParams(window.location.search).get('id')

  if (!container) {
    return
  }

  if (!produtoId) {
    exibirErro('Produto não informado.')
    return
  }

  exibirCarregamento(container, 'Carregando produto...')

  try {
    const resposta = await apiGet(
      `/produtos/${encodeURIComponent(produtoId)}`,
    )

    produtoAtual = resposta?.produto ?? resposta?.dados ?? resposta

    if (
      !produtoAtual?.id ||
      String(produtoAtual.status).toUpperCase() !== 'ACTIVE'
    ) {
      exibirErro('Este produto não está disponível.')
      return
    }

    renderizarProduto(produtoAtual)
    atualizarContadorCarrinho()
  } catch (erro) {
    console.error('Erro ao carregar produto:', erro)
    exibirErro('Não foi possível carregar os detalhes do produto.')
  }
}

/**
 * Apresenta os dados do produto na interface.
 * @param {object} produto
 * @returns {void}
 */
function renderizarProduto(produto) {
  const container = document.querySelector(SELETORES.container)
  const estoque = Number(produto.estoque ?? 0)
  const imagemUrl = produto.imagemUrl ?? produto.imagem_url

  const conteudo = document.createElement('div')
  conteudo.className = 'produto-detalhe__conteudo'

  if (imagemUrl) {
    const imagem = document.createElement('img')
    imagem.className = 'produto-detalhe__imagem'
    imagem.src = imagemUrl
    imagem.alt = produto.nome ?? 'Imagem do produto'
    imagem.loading = 'lazy'

    conteudo.appendChild(imagem)
  }

  const informacoes = document.createElement('div')
  informacoes.className = 'produto-detalhe__informacoes'

  const nome = document.createElement('h1')
  nome.className = 'produto-detalhe__nome'
  nome.textContent = produto.nome ?? 'Produto sem nome'

  const descricao = document.createElement('p')
  descricao.className = 'produto-detalhe__descricao'
  descricao.textContent = produto.descricao ?? 'Sem descrição disponível.'

  const preco = document.createElement('p')
  preco.className = 'produto-detalhe__preco'
  preco.textContent = formatarMoeda(Number(produto.preco))

  const disponibilidade = document.createElement('p')
  disponibilidade.className = 'produto-detalhe__estoque'
  disponibilidade.textContent = estoque > 0
    ? `${estoque} unidade(s) disponível(is)`
    : 'Produto indisponível'

  const rotuloQuantidade = document.createElement('label')
  rotuloQuantidade.htmlFor = 'produto-quantidade'
  rotuloQuantidade.textContent = 'Quantidade'

  const quantidade = document.createElement('input')
  quantidade.type = 'number'
  quantidade.id = 'produto-quantidade'
  quantidade.min = '1'
  quantidade.max = String(estoque)
  quantidade.value = '1'
  quantidade.disabled = estoque <= 0

  const botaoComprar = document.createElement('button')
  botaoComprar.type = 'button'
  botaoComprar.className = 'botao botao--primario'
  botaoComprar.textContent = estoque > 0 ? 'Comprar' : 'Sem estoque'
  botaoComprar.disabled = estoque <= 0

  botaoComprar.addEventListener('click', () => {
    comprarProduto(quantidade, botaoComprar)
  })

  informacoes.append(
    nome,
    descricao,
    preco,
    disponibilidade,
    rotuloQuantidade,
    quantidade,
    botaoComprar,
  )

  conteudo.appendChild(informacoes)
  container.replaceChildren(conteudo)

  const breadcrumb = document.querySelector(SELETORES.breadcrumb)

  if (breadcrumb) {
    breadcrumb.textContent = produto.nome ?? 'Produto'
  }
}

/**
 * Adiciona o produto ao carrinho e encaminha para a página.
 * @param {HTMLInputElement} campoQuantidade
 * @param {HTMLButtonElement} botao
 * @returns {void}
 */
function comprarProduto(campoQuantidade, botao) {
  if (!produtoAtual) {
    return
  }

  const quantidade = Number(campoQuantidade.value)

  if (!validarQuantidade(quantidade)) {
    notificarErro('Informe uma quantidade válida.')
    return
  }

  const estoque = Number(produtoAtual.estoque ?? 0)

  if (quantidade > estoque) {
    notificarErro('A quantidade solicitada excede o estoque disponível.')
    return
  }

  try {
    botao.disabled = true

    adicionarProduto(
      {
        id: Number(produtoAtual.id),
        nome: produtoAtual.nome,
        preco: Number(produtoAtual.preco),
        status: String(produtoAtual.status).toUpperCase(),
        estoque,
        imagemUrl: produtoAtual.imagemUrl
          ?? produtoAtual.imagem_url
          ?? null,
      },
      quantidade,
    )

    notificarSucesso('Produto adicionado ao carrinho.')

    window.location.href = '/carrinho.html'
  } catch (erro) {
    botao.disabled = false
    notificarErro(
      erro.message || 'Não foi possível adicionar o produto.',
    )
  }
}

/**
 * Atualiza o contador de produtos no cabeçalho.
 * @returns {void}
 */
function atualizarContadorCarrinho() {
  const contador = document.querySelector(
    SELETORES.contadorCarrinho,
  )

  if (!contador) {
    return
  }

  try {
    const carrinho = JSON.parse(
      localStorage.getItem('shopflow_carrinho') || '[]',
    )

    const quantidade = Array.isArray(carrinho)
      ? carrinho.reduce(
          (total, item) => total + Number(item.quantidade || 0),
          0,
        )
      : 0

    contador.textContent = String(quantidade)
  } catch {
    contador.textContent = '0'
  }
}

/**
 * Exibe um erro na área principal da página.
 * @param {string} mensagem
 * @returns {void}
 */
function exibirErro(mensagem) {
  const container = document.querySelector(SELETORES.container)

  if (container) {
    exibirEstadoErro(container, mensagem)
  } else {
    notificarErro(mensagem)
  }
}
