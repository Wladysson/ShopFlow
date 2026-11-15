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
  container: ['#detalhes-produto', '#produto-detalhes', '#produto'],
  nome: ['#produto-nome', '[data-produto-nome]'],
  descricao: ['#produto-descricao', '[data-produto-descricao]'],
  preco: ['#produto-preco', '[data-produto-preco]'],
  imagem: ['#produto-imagem', '[data-produto-imagem]'],
  estoque: ['#produto-estoque', '[data-produto-estoque]'],
  quantidade: ['#quantidade', '#produto-quantidade'],
  adicionar: ['#adicionar-carrinho', '[data-adicionar-carrinho]'],
}

let produtoAtual = null

document.addEventListener('DOMContentLoaded', inicializarPagina)

/**
 * Inicializa a página e carrega o produto solicitado.
 * @returns {Promise<void>}
 */
async function inicializarPagina() {
  const container = obterElemento(SELETORES.container)
  const produtoId = new URLSearchParams(window.location.search).get('id')

  if (!produtoId) {
    exibirErro('Produto não informado.')
    return
  }

  if (container) {
    exibirCarregamento(container, 'Carregando produto...')
  }

  try {
    const resposta = await apiGet(`/produtos/${encodeURIComponent(produtoId)}`)
    produtoAtual = resposta?.produto ?? resposta?.dados ?? resposta

    if (!produtoAtual?.id || !produtoAtivo(produtoAtual)) {
      exibirErro('Este produto não está disponível.')
      return
    }

    renderizarProduto(produtoAtual)
    configurarBotaoAdicionar()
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
  definirTexto(SELETORES.nome, produto.nome ?? 'Produto sem nome')
  definirTexto(SELETORES.descricao, produto.descricao ?? 'Sem descrição disponível.')
  definirTexto(SELETORES.preco, formatarMoeda(Number(produto.preco)))

  const imagem = obterElemento(SELETORES.imagem)
  const imagemUrl = produto.imagemUrl ?? produto.imagem_url

  if (imagem && imagemUrl) {
    imagem.src = imagemUrl
    imagem.alt = produto.nome ?? 'Imagem do produto'
    imagem.hidden = false
  } else if (imagem) {
    imagem.hidden = true
  }

  const estoque = Number(produto.estoque ?? 0)

  definirTexto(
    SELETORES.estoque,
    estoque > 0 ? `${estoque} unidade(s) disponível(is)` : 'Produto indisponível',
  )

  const campoQuantidade = obterElemento(SELETORES.quantidade)

  if (campoQuantidade) {
    campoQuantidade.min = '1'
    campoQuantidade.max = String(estoque)
    campoQuantidade.value = '1'
    campoQuantidade.disabled = estoque <= 0
  }

  const botaoAdicionar = obterElemento(SELETORES.adicionar)

  if (botaoAdicionar) {
    botaoAdicionar.disabled = estoque <= 0
    botaoAdicionar.textContent = estoque > 0 ? 'Adicionar ao carrinho' : 'Sem estoque'
  }
}

/**
 * Configura a ação de adicionar o produto ao carrinho.
 * @returns {void}
 */
function configurarBotaoAdicionar() {
  const botao = obterElemento(SELETORES.adicionar)

  if (!botao) {
    return
  }

  botao.addEventListener('click', () => {
    if (!produtoAtual) {
      return
    }

    const campoQuantidade = obterElemento(SELETORES.quantidade)
    const quantidade = Number(campoQuantidade?.value ?? 1)

    if (!validarQuantidade(quantidade)) {
      notificarErro('Informe uma quantidade válida.')
      return
    }

    try {
      adicionarProduto(
        {
          id: produtoAtual.id,
          nome: produtoAtual.nome,
          preco: Number(produtoAtual.preco),
          status: produtoAtual.status,
          estoque: Number(produtoAtual.estoque),
          imagemUrl: produtoAtual.imagemUrl ?? produtoAtual.imagem_url ?? null,
        },
        quantidade,
      )

      notificarSucesso('Produto adicionado ao carrinho.')
    } catch (erro) {
      notificarErro(erro.message || 'Não foi possível adicionar o produto.')
    }
  })
}

/**
 * Verifica se o produto está ativo.
 * @param {object} produto
 * @returns {boolean}
 */
function produtoAtivo(produto) {
  return String(produto.status ?? '').toUpperCase() === 'ACTIVE'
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
 * Exibe um erro na área principal da página.
 * @param {string} mensagem
 * @returns {void}
 */
function exibirErro(mensagem) {
  const container = obterElemento(SELETORES.container)

  if (container) {
    exibirEstadoErro(container, mensagem)
  } else {
    notificarErro(mensagem)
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
