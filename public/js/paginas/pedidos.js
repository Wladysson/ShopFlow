
/**
 * Comportamento da página de histórico de pedidos.
 * Camada: frontend / páginas.
 */

import { apiGet } from '../api.js'
import { exigirAutenticacao } from '../auth.js'
import { formatarMoeda, formatarData, formatarStatus } from '../formatadores.js'
import { notificarErro } from '../notificacoes.js'
import {
  exibirCarregamento,
  exibirEstadoErro,
  exibirEstadoVazio,
} from '../estado-tela.js'

const SELETORES = {
  lista: ['#lista-pedidos', '#pedidos-lista', '#pedidos'],
}

document.addEventListener('DOMContentLoaded', inicializarPagina)

/**
 * Inicializa a página e consulta os pedidos do cliente.
 * @returns {Promise<void>}
 */
async function inicializarPagina() {
  const container = obterElemento(SELETORES.lista)

  if (!container) {
    console.error('Lista de pedidos não encontrada.')
    return
  }

  exibirCarregamento(container, 'Carregando seus pedidos...')

  try {
    await exigirAutenticacao()
    await carregarPedidos()
  } catch (erro) {
    console.error('Erro ao carregar histórico de pedidos:', erro)

    if (erro.status === 401) {
      notificarErro('Sua sessão expirou. Faça login novamente.')
      window.location.href = '/login.html'
      return
    }

    exibirEstadoErro(container, 'Não foi possível carregar seus pedidos.')
  }
}

/**
 * Busca os pedidos do cliente autenticado.
 * @returns {Promise<void>}
 */
async function carregarPedidos() {
  const container = obterElemento(SELETORES.lista)

  const resposta = await apiGet('/pedidos')
  const pedidos = normalizarLista(resposta)

  if (pedidos.length === 0) {
    exibirEstadoVazio(container, 'Você ainda não realizou nenhum pedido.')
    return
  }

  renderizarPedidos(pedidos)
}

/**
 * Renderiza os pedidos recebidos da API.
 * @param {Array<object>} pedidos
 * @returns {void}
 */
function renderizarPedidos(pedidos) {
  const container = obterElemento(SELETORES.lista)

  if (!container) {
    return
  }

  const fragmento = document.createDocumentFragment()

  pedidos.forEach((pedido) => {
    if (!pedido.id) {
      return
    }

    fragmento.appendChild(criarCardPedido(pedido))
  })

  if (!fragmento.childNodes.length) {
    exibirEstadoVazio(container, 'Nenhum pedido disponível.')
    return
  }

  container.replaceChildren(fragmento)
}

/**
 * Cria o card visual de um pedido.
 * @param {object} pedido
 * @returns {HTMLElement}
 */
function criarCardPedido(pedido) {
  const artigo = document.createElement('article')
  artigo.className = 'pedido-card'

  const cabecalho = document.createElement('div')
  cabecalho.className = 'pedido-card__cabecalho'

  const identificador = document.createElement('h3')
  identificador.className = 'pedido-card__numero'
  identificador.textContent = `Pedido #${pedido.id}`

  const status = document.createElement('span')
  status.className = `pedido-card__status pedido-card__status--${String(
    pedido.status ?? 'PENDING',
  ).toLowerCase()}`
  status.textContent = formatarStatus(pedido.status ?? 'PENDING')

  cabecalho.append(identificador, status)

  const data = document.createElement('p')
  data.className = 'pedido-card__data'
  data.textContent = `Realizado em ${formatarData(
    pedido.createdAt ?? pedido.created_at ?? pedido.dataCriacao,
  )}`

  const total = document.createElement('p')
  total.className = 'pedido-card__total'
  total.textContent = `Total: ${formatarMoeda(Number(pedido.total ?? 0))}`

  const link = document.createElement('a')
  link.className = 'pedido-card__link'
  link.href = `/pedido.html?id=${encodeURIComponent(pedido.id)}`
  link.textContent = 'Ver detalhes'

  artigo.append(cabecalho, data, total, link)

  return artigo
}

/**
 * Normaliza os formatos de resposta da API.
 * @param {object|Array} resposta
 * @returns {Array<object>}
 */
function normalizarLista(resposta) {
  if (Array.isArray(resposta)) {
    return resposta
  }

  if (Array.isArray(resposta?.pedidos)) {
    return resposta.pedidos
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
