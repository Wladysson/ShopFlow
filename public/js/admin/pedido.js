/*
 *
 * Responsabilidades:
 * - Validar o acesso administrativo antes de carregar os dados.
 * - Consultar os detalhes de um pedido específico pela API.
 * - Apresentar informações do cliente, entrega, itens e valores.
 * - Permitir a atualização do status do pedido.
 */

import { apiGet, apiPatch } from '../api.js';
import { exigirAdministrador } from '../auth.js';
import { formatarData, formatarMoeda, formatarStatus } from '../formatadores.js';
import {
  notificarErro,
  notificarSucesso,
} from '../notificacoes.js';
import {
  exibirCarregamento,
  exibirEstadoErro,
  limparEstado,
} from '../estado-tela.js';

// Identifica os elementos utilizados na apresentação dos detalhes do pedido.
const elementos = {
  titulo: document.querySelector('[data-pedido-titulo]'),
  identificador: document.querySelector('[data-pedido-id]'),
  status: document.querySelector('[data-pedido-status]'),
  data: document.querySelector('[data-pedido-data]'),

  clienteNome: document.querySelector('[data-cliente-nome]'),
  clienteEmail: document.querySelector('[data-cliente-email]'),

  endereco: document.querySelector('[data-pedido-endereco]'),

  itens: document.querySelector('[data-pedido-itens]'),
  subtotal: document.querySelector('[data-pedido-subtotal]'),
  frete: document.querySelector('[data-pedido-frete]'),
  total: document.querySelector('[data-pedido-total]'),

  statusForm: document.querySelector('#form-status-pedido'),
  statusSelect: document.querySelector('#status-pedido'),
  statusBotao: document.querySelector('#btn-atualizar-status'),

  mensagem: document.querySelector('[data-pedido-mensagem]'),
};

// Estados que podem ser apresentados no gerenciamento de pedidos.
const STATUS_PEDIDOS = {
  PENDING: 'Pendente',
  PAID: 'Pago',
  PROCESSING: 'Em processamento',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregue',
  CANCELLED: 'Cancelado',
};

// Identificador do pedido obtido pela query string da página.
let pedidoAtual = null;

// Retorna o primeiro valor disponível entre os campos alternativos do DTO.
function obterValor(objeto, ...campos) {
  for (const campo of campos) {
    const valor = objeto?.[campo];

    if (valor !== undefined && valor !== null) {
      return valor;
    }
  }

  return null;
}

// Obtém o identificador informado na URL e valida seu formato.
function obterIdPedido() {
  const parametros = new URLSearchParams(window.location.search);
  const identificador = Number(parametros.get('id'));

  if (!Number.isSafeInteger(identificador) || identificador <= 0) {
    throw new Error('Identificador do pedido inválido.');
  }

  return identificador;
}

// Padroniza a apresentação do status, inclusive para valores desconhecidos.
function obterStatusPedido(status) {
  if (!status) {
    return 'Não informado';
  }

  return STATUS_PEDIDOS[status] ?? formatarStatus(status);
}

// Atualiza o conteúdo textual de um elemento sem interpretar HTML recebido da API.
function definirTexto(elemento, valor, alternativa = 'Não informado') {
  if (!elemento) {
    return;
  }

  elemento.textContent = valor ?? alternativa;
}

// Apresenta o endereço de entrega com os campos disponíveis no retorno da API.
function formatarEndereco(endereco) {
  if (!endereco || typeof endereco !== 'object') {
    return 'Endereço não informado.';
  }

  const logradouro = obterValor(endereco, 'logradouro', 'rua');
  const numero = obterValor(endereco, 'numero');
  const complemento = obterValor(endereco, 'complemento');
  const bairro = obterValor(endereco, 'bairro');
  const cidade = obterValor(endereco, 'cidade');
  const estado = obterValor(endereco, 'estado', 'uf');
  const cep = obterValor(endereco, 'cep');

  // Mantém apenas os campos preenchidos para evitar separadores desnecessários.
  const linhas = [
    [logradouro, numero].filter(Boolean).join(', '),
    complemento,
    bairro,
    [cidade, estado].filter(Boolean).join(' - '),
    cep ? `CEP: ${cep}` : null,
  ].filter(Boolean);

  return linhas.length > 0 ? linhas.join('\n') : 'Endereço não informado.';
}

// Cria um elemento textual para apresentar os dados de cada item do pedido.
function criarElementoTexto(tag, classe, texto) {
  const elemento = document.createElement(tag);

  if (classe) {
    elemento.className = classe;
  }

  elemento.textContent = texto;

  return elemento;
}

// Calcula o subtotal do item usando o preço registrado no pedido.
function calcularSubtotalItem(item) {
  const quantidade = Number(obterValor(item, 'quantidade') ?? 0);
  const preco = Number(
    obterValor(item, 'precoUnitario', 'preco_unitario', 'preco') ?? 0,
  );

  if (!Number.isFinite(quantidade) || !Number.isFinite(preco)) {
    return 0;
  }

  return quantidade * preco;
}

// Renderiza os produtos que fazem parte do pedido.
function renderizarItens(itens) {
  if (!elementos.itens) {
    return;
  }

  elementos.itens.replaceChildren();

  if (!Array.isArray(itens) || itens.length === 0) {
    elementos.itens.append(
      criarElementoTexto('p', 'estado-vazio', 'Este pedido não possui itens.'),
    );
    return;
  }

  // Cada item utiliza o preço histórico registrado no momento da compra.
  for (const item of itens) {
    const produto = item.produto ?? item;
    const nome = obterValor(item, 'nome') ?? obterValor(produto, 'nome');
    const quantidade = Number(obterValor(item, 'quantidade') ?? 0);
    const preco = Number(
      obterValor(item, 'precoUnitario', 'preco_unitario', 'preco') ?? 0,
    );
    const subtotal = calcularSubtotalItem(item);

    const linha = document.createElement('article');
    linha.className = 'pedido-item';

    const informacoes = document.createElement('div');
    informacoes.className = 'pedido-item__informacoes';

    informacoes.append(
      criarElementoTexto(
        'h3',
        'pedido-item__nome',
        nome ?? 'Produto não identificado',
      ),
      criarElementoTexto(
        'p',
        'pedido-item__quantidade',
        `Quantidade: ${quantidade}`,
      ),
      criarElementoTexto(
        'p',
        'pedido-item__preco',
        `Preço unitário: ${formatarMoeda(preco)}`,
      ),
    );

    const valor = criarElementoTexto(
      'strong',
      'pedido-item__subtotal',
      formatarMoeda(subtotal),
    );

    linha.append(informacoes, valor);
    elementos.itens.append(linha);
  }
}

// Apresenta os dados gerais do pedido na interface administrativa.
function renderizarResumo(pedido) {
  const identificador = obterValor(pedido, 'id');
  const status = obterValor(pedido, 'status');
  const data = obterValor(pedido, 'createdAt', 'created_at', 'dataCriacao');

  definirTexto(elementos.titulo, `Pedido #${identificador}`);
  definirTexto(elementos.identificador, identificador);
  definirTexto(elementos.status, obterStatusPedido(status));
  definirTexto(
    elementos.data,
    data ? formatarData(data) : null,
  );

  // Os dados do cliente podem vir diretamente no pedido ou em um objeto relacionado.
  const cliente = pedido.cliente ?? pedido.usuario ?? pedido.user ?? {};

  definirTexto(
    elementos.clienteNome,
    obterValor(cliente, 'nome', 'name'),
  );

  definirTexto(
    elementos.clienteEmail,
    obterValor(cliente, 'email'),
  );

  // O endereço pode ser retornado com nomes diferentes conforme o DTO do backend.
  const endereco = pedido.endereco ?? pedido.enderecoEntrega ?? null;

  definirTexto(
    elementos.endereco,
    formatarEndereco(endereco),
    'Endereço não informado.',
  );

  // Os valores totais devem vir do backend, não ser recalculados com preços atuais.
  const subtotal = obterValor(pedido, 'subtotal', 'subtotalValor');
  const frete = obterValor(pedido, 'frete', 'valorFrete');
  const total = obterValor(pedido, 'total', 'valorTotal');

  definirTexto(
    elementos.subtotal,
    subtotal !== null ? formatarMoeda(Number(subtotal)) : null,
  );

  definirTexto(
    elementos.frete,
    frete !== null ? formatarMoeda(Number(frete)) : null,
  );

  definirTexto(
    elementos.total,
    total !== null ? formatarMoeda(Number(total)) : null,
  );

  // Mantém o seletor sincronizado com o status persistido.
  if (elementos.statusSelect) {
    elementos.statusSelect.value = status ?? '';
  }

  renderizarItens(pedido.itens ?? pedido.produtos ?? []);
}

// Consulta os dados completos de um pedido específico.
async function carregarPedido() {
  exibirCarregamento(
    elementos.mensagem ?? elementos.itens,
    'Carregando detalhes do pedido...',
  );

  try {
    const resposta = await apiGet(`/pedidos/${pedidoAtual}`);

    // Alguns endpoints retornam o pedido diretamente; outros utilizam a propriedade pedido.
    const pedido = resposta?.pedido ?? resposta?.data ?? resposta;

    if (!pedido || typeof pedido !== 'object' || !pedido.id) {
      throw new Error('A API não retornou os dados esperados do pedido.');
    }

    renderizarResumo(pedido);

    // Guarda os dados carregados para atualizar a interface após uma alteração.
    pedidoAtual = Number(pedido.id);

    limparEstado(elementos.mensagem ?? elementos.itens);
  } catch (erro) {
    exibirEstadoErro(
      elementos.mensagem ?? elementos.itens,
      erro.message || 'Não foi possível carregar os detalhes do pedido.',
    );

    notificarErro(
      erro.message || 'Não foi possível carregar os detalhes do pedido.',
    );

    throw erro;
  }
}

// Envia a alteração de status e atualiza os dados apresentados.
async function atualizarStatusPedido(evento) {
  evento.preventDefault();

  const novoStatus = elementos.statusSelect?.value;

  if (!novoStatus || !Object.hasOwn(STATUS_PEDIDOS, novoStatus)) {
    notificarErro('Selecione um status válido para o pedido.');
    return;
  }

  if (!pedidoAtual) {
    notificarErro('Nenhum pedido foi carregado.');
    return;
  }

  const statusAnterior = elementos.statusSelect.value;

  if (elementos.statusBotao) {
    elementos.statusBotao.disabled = true;
    elementos.statusBotao.textContent = 'Atualizando...';
  }

  try {
    // O backend deve validar se a transição entre os status é permitida.
    await apiPatch(`/pedidos/${pedidoAtual}/status`, {
      status: novoStatus,
    });

    notificarSucesso('Status do pedido atualizado com sucesso.');

    // Reconsulta o pedido para exibir o estado efetivamente persistido.
    await carregarPedido();
  } catch (erro) {
    // Restaura o valor anterior quando a atualização não for concluída.
    if (elementos.statusSelect) {
      elementos.statusSelect.value = statusAnterior;
    }

    notificarErro(
      erro.message || 'Não foi possível atualizar o status do pedido.',
    );
  } finally {
    if (elementos.statusBotao) {
      elementos.statusBotao.disabled = false;
      elementos.statusBotao.textContent = 'Atualizar status';
    }
  }
}

// Registra os eventos disponíveis na página.
function configurarEventos() {
  elementos.statusForm?.addEventListener(
    'submit',
    atualizarStatusPedido,
  );
}

// Inicializa a página após validar a sessão administrativa.
async function inicializar() {
  try {
    await exigirAdministrador();

    pedidoAtual = obterIdPedido();

    configurarEventos();

    await carregarPedido();
  } catch (erro) {
    console.error('Erro ao inicializar os detalhes administrativos:', erro);

    if (erro.message?.includes('Identificador')) {
      exibirEstadoErro(
        elementos.mensagem ?? elementos.itens,
        erro.message,
      );
    }
  }
}

// Aguarda o documento estar disponível antes de acessar seus elementos.
document.addEventListener('DOMContentLoaded', inicializar);
