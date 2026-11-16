/*
 * Responsabilidades:
 * - Consultar os pedidos cadastrados na aplicação.
 * - Exibir os pedidos em uma tabela administrativa.
 * - Pesquisar pedidos por identificador ou dados do cliente.
 * - Filtrar pedidos pelo status.
 * - Controlar a paginação da listagem.
 * - Permitir a atualização do status de um pedido.
 * - Direcionar o administrador para a página de detalhes.
 */

// Importa as funções responsáveis pelas requisições HTTP.
import { apiGet, apiPatch } from '../api.js';

// Importa a verificação da sessão e da permissão administrativa.
import { exigirAdministrador } from '../auth.js';

// Importa os formatadores utilizados na apresentação dos dados.
import { formatarMoeda, formatarData } from '../formatadores.js';

// Importa as notificações utilizadas para informar o resultado das operações.
import { notificarErro, notificarSucesso } from '../notificacoes.js';

// Importa os componentes responsáveis pelos estados visuais da interface.
import {
  exibirCarregamento,
  exibirEstadoErro,
  exibirEstadoVazio,
  limparEstado,
} from '../estado-tela.js';

// Centraliza as referências aos elementos HTML da página.
const elementos = {
  tabela: document.querySelector(
    '#tabela-pedidos tbody, #lista-pedidos, [data-lista-pedidos]',
  ),
  formularioBusca: document.querySelector(
    '#form-busca, [data-form-busca]',
  ),
  campoBusca: document.querySelector(
    '#busca, #pesquisa, [name="busca"], [data-busca]',
  ),
  filtroStatus: document.querySelector(
    '#filtro-status, [name="status"], [data-filtro-status]',
  ),
  paginacao: document.querySelector(
    '#paginacao, [data-paginacao]',
  ),
};

// Armazena os pedidos carregados e controla a página atual.
let pedidos = [];
let paginaAtual = 1;

// Define a quantidade de pedidos exibidos em cada página.
const ITENS_POR_PAGINA = 10;

// Centraliza os status conhecidos e seus respectivos rótulos.
const STATUS_PEDIDOS = {
  PENDING: 'Pendente',
  PAID: 'Pago',
  PROCESSING: 'Em processamento',
  SHIPPED: 'Enviado',
  DELIVERED: 'Entregue',
  CANCELLED: 'Cancelado',
};

// Normaliza os formatos de resposta aceitos pela listagem.
function obterLista(resposta) {
  if (Array.isArray(resposta)) {
    return resposta;
  }

  if (Array.isArray(resposta?.pedidos)) {
    return resposta.pedidos;
  }

  if (Array.isArray(resposta?.dados)) {
    return resposta.dados;
  }

  return [];
}

// Retorna o status do pedido em formato padronizado.
function obterStatus(pedido) {
  return String(pedido.status ?? 'PENDING').toUpperCase();
}

// Obtém o nome do cliente a partir dos formatos esperados pela API.
function obterNomeCliente(pedido) {
  return (
    pedido.usuario?.nome ??
    pedido.cliente?.nome ??
    pedido.nomeCliente ??
    pedido.nome_cliente ??
    'Cliente não identificado'
  );
}

// Obtém o e-mail do cliente quando essa informação estiver disponível.
function obterEmailCliente(pedido) {
  return (
    pedido.usuario?.email ??
    pedido.cliente?.email ??
    pedido.emailCliente ??
    pedido.email_cliente ??
    ''
  );
}

// Obtém a data de criação do pedido.
function obterDataPedido(pedido) {
  return (
    pedido.createdAt ??
    pedido.created_at ??
    pedido.dataCriacao ??
    pedido.data_criacao ??
    null
  );
}

// Obtém o valor total do pedido sem assumir um único nome de propriedade.
function obterTotalPedido(pedido) {
  return Number(
    pedido.total ??
    pedido.valorTotal ??
    pedido.valor_total ??
    0,
  );
}

// Converte o status técnico para o texto apresentado na interface.
function formatarStatusPedido(status) {
  return STATUS_PEDIDOS[status] ?? 'Status desconhecido';
}

// Cria uma célula de tabela utilizando textContent para evitar HTML não confiável.
function criarCelula(valor, classe = '') {
  const celula = document.createElement('td');

  celula.textContent = valor ?? '—';

  if (classe) {
    celula.className = classe;
  }

  return celula;
}

// Cria botões de ação associados ao identificador do pedido.
function criarBotao(texto, acao, identificador, classe) {
  const botao = document.createElement('button');

  botao.type = 'button';
  botao.textContent = texto;
  botao.className = classe;
  botao.dataset.acao = acao;
  botao.dataset.id = identificador;

  return botao;
}

// Cria o seletor de status utilizado para atualizar um pedido.
function criarSeletorStatus(pedido) {
  const seletor = document.createElement('select');
  const statusAtual = obterStatus(pedido);

  seletor.className = 'campo campo--pequeno';
  seletor.dataset.statusPedido = pedido.id;
  seletor.setAttribute(
    'aria-label',
    `Novo status do pedido ${pedido.id}`,
  );

  // Inclui os status disponíveis para atualização.
  Object.entries(STATUS_PEDIDOS).forEach(([valor, rotulo]) => {
    const opcao = document.createElement('option');

    opcao.value = valor;
    opcao.textContent = rotulo;

    seletor.append(opcao);
  });

  // Mantém o status atual selecionado quando ele for conhecido.
  if (STATUS_PEDIDOS[statusAtual]) {
    seletor.value = statusAtual;
  } else {
    seletor.disabled = true;
  }

  return seletor;
}

// Monta a linha da tabela com as informações principais do pedido.
function criarLinhaPedido(pedido) {
  const linha = document.createElement('tr');
  const identificador = String(pedido.id);
  const status = obterStatus(pedido);
  const data = obterDataPedido(pedido);
  const total = obterTotalPedido(pedido);

  // Adiciona os dados básicos do pedido.
  linha.append(
    criarCelula(`#${identificador}`),
    criarCelula(obterNomeCliente(pedido)),
    criarCelula(data ? formatarData(data) : '—'),
    criarCelula(formatarMoeda(total)),
  );

  // Cria o indicador visual correspondente ao status.
  const celulaStatus = document.createElement('td');
  const indicadorStatus = document.createElement('span');

  indicadorStatus.className = `status status--${status.toLowerCase()}`;
  indicadorStatus.textContent = formatarStatusPedido(status);

  celulaStatus.append(indicadorStatus);
  linha.append(celulaStatus);

  // Agrupa os controles disponíveis para cada pedido.
  const celulaAcoes = document.createElement('td');
  const grupoAcoes = document.createElement('div');

  grupoAcoes.className = 'acoes-tabela';

  // Permite abrir a página com os detalhes completos do pedido.
  grupoAcoes.append(
    criarBotao(
      'Detalhes',
      'detalhes',
      identificador,
      'botao botao--secundario botao--pequeno',
    ),
  );

  // Adiciona o seletor e o botão responsável pela atualização do status.
  const seletorStatus = criarSeletorStatus(pedido);

  const botaoAtualizar = criarBotao(
    'Atualizar',
    'atualizar-status',
    identificador,
    'botao botao--primario botao--pequeno',
  );

  // Desabilita a atualização quando o status não é reconhecido.
  botaoAtualizar.disabled = seletorStatus.disabled;

  grupoAcoes.append(seletorStatus, botaoAtualizar);
  celulaAcoes.append(grupoAcoes);
  linha.append(celulaAcoes);

  return linha;
}

// Aplica os filtros de pesquisa e status sobre os pedidos carregados.
function obterPedidosFiltrados() {
  const termo = elementos.campoBusca?.value
    .trim()
    .toLocaleLowerCase('pt-BR') ?? '';

  const statusSelecionado = elementos.filtroStatus?.value ?? '';

  return pedidos.filter((pedido) => {
    // Prepara os dados utilizados na pesquisa textual.
    const identificador = String(pedido.id ?? '').toLocaleLowerCase('pt-BR');
    const nomeCliente = obterNomeCliente(pedido).toLocaleLowerCase('pt-BR');
    const emailCliente = obterEmailCliente(pedido).toLocaleLowerCase('pt-BR');

    // Verifica se o pedido corresponde ao termo informado.
    const correspondeBusca =
      !termo ||
      identificador.includes(termo) ||
      nomeCliente.includes(termo) ||
      emailCliente.includes(termo);

    // Verifica se o pedido corresponde ao status selecionado.
    const correspondeStatus =
      !statusSelecionado ||
      obterStatus(pedido) === statusSelecionado;

    return correspondeBusca && correspondeStatus;
  });
}

// Cria os controles utilizados para navegar entre as páginas.
function renderizarPaginacao(totalPaginas) {
  if (!elementos.paginacao) {
    return;
  }

  elementos.paginacao.replaceChildren();

  // Oculta a navegação quando existe somente uma página.
  if (totalPaginas <= 1) {
    return;
  }

  // Cria o botão para retornar à página anterior.
  const botaoAnterior = document.createElement('button');

  botaoAnterior.type = 'button';
  botaoAnterior.className = 'botao botao--secundario botao--pequeno';
  botaoAnterior.textContent = 'Anterior';
  botaoAnterior.disabled = paginaAtual <= 1;

  botaoAnterior.addEventListener('click', () => {
    paginaAtual -= 1;
    renderizarPedidos();
  });

  // Exibe a posição atual da paginação.
  const indicador = document.createElement('span');

  indicador.textContent = `Página ${paginaAtual} de ${totalPaginas}`;

  // Cria o botão para avançar à próxima página.
  const botaoProxima = document.createElement('button');

  botaoProxima.type = 'button';
  botaoProxima.className = 'botao botao--secundario botao--pequeno';
  botaoProxima.textContent = 'Próxima';
  botaoProxima.disabled = paginaAtual >= totalPaginas;

  botaoProxima.addEventListener('click', () => {
    paginaAtual += 1;
    renderizarPedidos();
  });

  elementos.paginacao.append(
    botaoAnterior,
    indicador,
    botaoProxima,
  );
}

// Renderiza a tabela considerando os filtros e a paginação.
function renderizarPedidos() {
  if (!elementos.tabela) {
    return;
  }

  const filtrados = obterPedidosFiltrados();

  // Calcula a quantidade de páginas necessárias.
  const totalPaginas = Math.max(
    1,
    Math.ceil(filtrados.length / ITENS_POR_PAGINA),
  );

  // Evita manter uma página inválida após a aplicação dos filtros.
  paginaAtual = Math.min(paginaAtual, totalPaginas);

  const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;

  const pedidosDaPagina = filtrados.slice(
    inicio,
    inicio + ITENS_POR_PAGINA,
  );

  // Limpa os estados e os registros anteriormente renderizados.
  limparEstado(elementos.tabela);
  elementos.tabela.replaceChildren();

  // Apresenta uma mensagem quando não existem pedidos correspondentes.
  if (filtrados.length === 0) {
    exibirEstadoVazio(
      elementos.tabela,
      'Nenhum pedido encontrado.',
    );

    renderizarPaginacao(0);
    return;
  }

  // Monta as linhas antes de inseri-las na tabela.
  const fragmento = document.createDocumentFragment();

  pedidosDaPagina.forEach((pedido) => {
    fragmento.append(criarLinhaPedido(pedido));
  });

  elementos.tabela.append(fragmento);

  // Atualiza os controles de navegação.
  renderizarPaginacao(totalPaginas);
}

// Consulta os pedidos disponibilizados pela API.
async function carregarPedidos() {
  if (elementos.tabela) {
    exibirCarregamento(
      elementos.tabela,
      'Carregando pedidos...',
    );
  }

  try {
    const resposta = await apiGet('/pedidos');

    pedidos = obterLista(resposta);
    paginaAtual = 1;

    renderizarPedidos();
  } catch (erro) {
    if (elementos.tabela) {
      exibirEstadoErro(
        elementos.tabela,
        'Não foi possível carregar os pedidos.',
      );
    }

    notificarErro(
      erro.message || 'Erro ao carregar pedidos.',
    );
  }
}

// Solicita a atualização do status de um pedido ao backend.
async function atualizarStatusPedido(identificador, novoStatus) {
  // Localiza o pedido para validar a operação na interface.
  const pedido = pedidos.find(
    (item) => String(item.id) === String(identificador),
  );

  if (!pedido) {
    notificarErro('Pedido não encontrado.');
    return;
  }

  const statusAtual = obterStatus(pedido);

  // Impede o envio de valores de status desconhecidos.
  if (!Object.hasOwn(STATUS_PEDIDOS, novoStatus)) {
    notificarErro('Selecione um status válido.');
    return;
  }

  // Evita requisições desnecessárias quando o status não foi alterado.
  if (statusAtual === novoStatus) {
    notificarErro('O pedido já possui esse status.');
    return;
  }

  // Solicita confirmação antes de alterar o pedido.
  const confirmado = window.confirm(
    `Deseja alterar o status do pedido #${identificador} para "${formatarStatusPedido(novoStatus)}"?`,
  );

  if (!confirmado) {
    renderizarPedidos();
    return;
  }

  try {
    // TODO: Confirmar o endpoint e o formato do corpo com o contrato definitivo da API.
    // TODO: O backend deve validar as transições permitidas entre os status.
    // TODO: Registrar o usuário responsável pela alteração no histórico do pedido.
    await apiPatch(
      `/pedidos/${encodeURIComponent(identificador)}/status`,
      { status: novoStatus },
    );

    notificarSucesso(
      'Status do pedido atualizado com sucesso.',
    );

    // Atualiza a listagem para apresentar os dados persistidos pelo servidor.
    await carregarPedidos();
  } catch (erro) {
    notificarErro(
      erro.message || 'Não foi possível atualizar o status do pedido.',
    );

    // Restaura a tabela ao estado anterior caso a operação falhe.
    renderizarPedidos();
  }
}

// Abre a página administrativa com os detalhes de um pedido.
function abrirDetalhesPedido(identificador) {
  window.location.href =
    `/admin/pedido.html?id=${encodeURIComponent(identificador)}`;
}

// Registra os eventos de pesquisa, filtros e ações da tabela.
function configurarEventos() {
  // Impede o envio tradicional do formulário de pesquisa.
  elementos.formularioBusca?.addEventListener('submit', (evento) => {
    evento.preventDefault();

    paginaAtual = 1;
    renderizarPedidos();
  });

  // Atualiza a listagem enquanto o administrador digita.
  elementos.campoBusca?.addEventListener('input', () => {
    paginaAtual = 1;
    renderizarPedidos();
  });

  // Atualiza a listagem quando o status selecionado é alterado.
  elementos.filtroStatus?.addEventListener('change', () => {
    paginaAtual = 1;
    renderizarPedidos();
  });

  // Utiliza delegação de eventos para tratar os botões da tabela.
  elementos.tabela?.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button[data-acao]');

    if (!botao) {
      return;
    }

    const { acao, id } = botao.dataset;

    // Abre os detalhes do pedido selecionado.
    if (acao === 'detalhes') {
      abrirDetalhesPedido(id);
      return;
    }

    // Identifica o seletor de status associado ao pedido.
    if (acao === 'atualizar-status') {
      const seletor = elementos.tabela.querySelector(
        `select[data-status-pedido="${CSS.escape(id)}"]`,
      );

      if (!seletor) {
        notificarErro(
          'Não foi possível identificar o status selecionado.',
        );

        return;
      }

      // Encaminha a alteração para a função responsável pela operação.
      atualizarStatusPedido(id, seletor.value);
    }
  });
}

// Inicializa a página após verificar a permissão administrativa.
async function inicializar() {
  try {
    await exigirAdministrador();

    configurarEventos();
    await carregarPedidos();
  } catch (erro) {
    // Redireciona usuários sem sessão ou sem autorização administrativa.
    if (erro.status === 401 || erro.status === 403) {
      window.location.href = '/login.html';
      return;
    }

    notificarErro(
      erro.message || 'Não foi possível inicializar o gerenciamento de pedidos.',
    );
  }
}

inicializar();
