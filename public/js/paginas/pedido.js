
/**
 * Comportamento da página de detalhes do pedido.
 * Camada: frontend / páginas.
 */

import { apiGet } from '../api.js'
import { exigirAutenticacao } from '../auth.js'
import {
  formatarMoeda,
  formatarData,
  formatarStatus,
} from '../formatadores.js'
import { notificarErro } from '../notificacoes.js'
import {
  exibirCarregamento,
  exibirEstadoErro,
} from '../estado-tela.js'

const SELETORES = {
  container: ['#detalhes-pedido', '#pedido-detalhes', '#pedido'],
  identificador: ['#pedido-numero', '[data-pedido-numero]'],
  status: ['#pedido-status', '[data-pedido-status]'],
  data: ['#pedido-data', '[data-pedido-data]'],
  subtotal: ['#pedido-subtotal', '#subtotal'],
  frete: ['#pedido-frete', '#frete'],
  total: ['#pedido-total', '#total'],
  endereco: ['#pedido-endereco', '[data-pedido-endereco]'],
  itens: ['#itens-pedido', '#pedido-itens'],
}

document.addEventListener('DOMContentLoaded', inicializarPagina)

/**
 * Inicializa a página e consulta os detalhes do pedido.
 * @returns {Promise<void>}
 */
async function inicializarPagina() {
  const container = obterElemento(SELETORES.container)
  const pedidoId = new URLSearchParams(window.location.search).get('id')

  if (!container) {
    console.error('Container de detalhes do pedido não encontrado.')
    return
  }

  if (!pedidoId) {
    exibirErro('Pedido não informado.')
    return
  }

  exibirCarregamento(container, 'Carregando detalhes do pedido...')

  try {
    await exigirAutenticacao()
    await carregarPedido(pedidoId)
  } catch (erro) {
    console.error('Erro ao carregar pedido:', erro)

    if (erro.status === 401) {
      notificarErro('Sua sessão expirou. Faça login novamente.')
      window.location.href = '/login.html'
      return
    }

    exibirErro(
      erro.status === 403 || erro.status === 404
        ? 'Pedido não encontrado ou você não possui permissão para visualizá-lo.'
        : 'Não foi possível carregar os detalhes do pedido.',
    )
  }
}

/**
 * Busca os dados de um pedido na API.
 * @param {string} pedidoId
 * @returns {Promise<void>}
 */
async function carregarPedido(pedidoId) {
  const resposta = await apiGet(`/pedidos/${encodeURIComponent(pedidoId)}`)
  const pedido = resposta?.pedido ?? resposta?.dados ?? resposta

  if (!pedido?.id) {
    exibirErro('Não foi possível localizar o pedido.')
    return
  }

  renderizarPedido(pedido)
}

/**
 * Apresenta os dados gerais e os itens do pedido.
 * @param {object} pedido
 * @returns {void}
 */
function renderizarPedido(pedido) {
  definirTexto(SELETORES.identificador, `Pedido #${pedido.id}`)
  definirTexto(SELETORES.status, formatarStatus(pedido.status ?? 'PENDING'))
  definirTexto(
    SELETORES.data,
    formatarData(pedido.createdAt ?? pedido.created_at ?? pedido.dataCriacao),
  )

  const subtotal = Number(pedido.subtotal ?? pedido.subtotalValor ?? 0)
  const frete = Number(pedido.frete ?? pedido.valorFrete ?? 0)
  const total = Number(pedido.total ?? subtotal + frete)

  definirTexto(SELETORES.subtotal, formatarMoeda(subtotal))
  definirTexto(SELETORES.frete, frete === 0 ? 'Grátis' : formatarMoeda(frete))
  definirTexto(SELETORES.total, formatarMoeda(total))

  renderizarEndereco(pedido.endereco)
  renderizarItens(pedido.itens ?? pedido.produtos ?? [])
}

/**
 * Apresenta o endereço de entrega do pedido.
 * @param {object|null} endereco
 * @returns {void}
 */
function renderizarEndereco(endereco) {
  const container = obterElemento(SELETORES.endereco)

  if (!container) {
    return
  }

  if (!endereco) {
    container.textContent = 'Endereço não disponível.'
    return
  }

  const linhas = [
    [endereco.logradouro, endereco.numero].filter(Boolean).join(', '),
    endereco.complemento,
    endereco.bairro,
    [endereco.cidade, endereco.estado].filter(Boolean).join(' - '),
    endereco.cep ? `CEP: ${endereco.cep}` : null,
  ].filter(Boolean)

  container.replaceChildren()

  linhas.forEach((linha) => {
    const paragrafo = document.createElement('p')
    paragrafo.textContent = linha
    container.appendChild(paragrafo)
  })
}

/**
 * Apresenta os produtos incluídos no pedido.
 * @param {Array<object>} itens
 * @returns {void}
 */
function renderizarItens(itens) {
  const container = obterElemento(SELETORES.itens)

  if (!container) {
    return
  }

  if (!Array.isArray(itens) || itens.length === 0) {
    container.textContent = 'Nenhum item encontrado neste pedido.'
    return
  }

  const fragmento = document.createDocumentFragment()

  itens.forEach((item) => {
    fragmento.appendChild(criarItemPedido(item))
  })

  container.replaceChildren(fragmento)
}

/**
 * Cria a apresentação de um produto do pedido.
 * @param {object} item
 * @returns {HTMLElement}
 */
function criarItemPedido(item) {
  const artigo = document.createElement('article')
  artigo.className = 'pedido-item'

  const nome = document.createElement('h3')
  nome.className = 'pedido-item__nome'
  nome.textContent = item.nome ?? item.produto?.nome ?? 'Produto'

  const quantidade = Number(item.quantidade ?? 0)
  const precoUnitario = Number(item.precoUnitario ?? item.preco_unitario ?? item.preco ?? 0)

  const detalhes = document.createElement('p')
  detalhes.className = 'pedido-item__detalhes'
  detalhes.textContent = `${quantidade} unidade(s) × ${formatarMoeda(precoUnitario)}`

  const total = document.createElement('p')
  total.className = 'pedido-item__total'
  total.textContent = formatarMoeda(
    Number(item.subtotal ?? item.total ?? quantidade * precoUnitario),
  )

  artigo.append(nome, detalhes, total)

  return artigo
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
 * Exibe uma mensagem de erro na área principal.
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
