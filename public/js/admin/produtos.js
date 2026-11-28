
import { apiDelete, apiGet } from '../api.js';
import { exigirAdministrador } from '../auth.js';
import { formatarMoeda, formatarData } from '../formatadores.js';
import { notificarErro, notificarSucesso } from '../notificacoes.js';
import {
  exibirCarregamento,
  exibirEstadoErro,
  exibirEstadoVazio,
  limparEstado,
} from '../estado-tela.js';

const elementos = {
  tabela: document.querySelector(
    '#tabela-produtos tbody, #lista-produtos, [data-lista-produtos]',
  ),
  formularioBusca: document.querySelector('#form-busca, [data-form-busca]'),
  campoBusca: document.querySelector(
    '#busca, #pesquisa, [name="busca"], [data-busca]',
  ),
  filtroStatus: document.querySelector(
    '#filtro-status, [name="status"], [data-filtro-status]',
  ),
  filtroCategoria: document.querySelector(
    '#filtro-categoria, [name="categoria"], [data-filtro-categoria]',
  ),
  botaoNovo: document.querySelector(
    '#btn-novo-produto, [data-novo-produto]',
  ),
  paginacao: document.querySelector('#paginacao, [data-paginacao]'),
};

let produtos = [];
let categorias = [];
let paginaAtual = 1;
const ITENS_POR_PAGINA = 10;

function obterLista(resposta, propriedade) {
  if (Array.isArray(resposta)) {
    return resposta;
  }

  if (Array.isArray(resposta?.[propriedade])) {
    return resposta[propriedade];
  }

  if (Array.isArray(resposta?.dados)) {
    return resposta.dados;
  }

  return [];
}

function obterStatus(produto) {
  return produto.status ?? (produto.ativo === false ? 'INACTIVE' : 'ACTIVE');
}

function obterCategoriaId(produto) {
  return produto.categoriaId ?? produto.categoria_id ?? produto.categoria?.id;
}

function obterNomeCategoria(produto) {
  return (
    produto.categoria?.nome ??
    categorias.find((categoria) => String(categoria.id) === String(obterCategoriaId(produto)))
      ?.nome ??
    'Sem categoria'
  );
}

function criarCelula(conteudo, classe = '') {
  const celula = document.createElement('td');
  celula.textContent = conteudo;

  if (classe) {
    celula.className = classe;
  }

  return celula;
}

function criarBotao(texto, classe, acao, identificador, titulo) {
  const botao = document.createElement('button');

  botao.type = 'button';
  botao.className = classe;
  botao.textContent = texto;
  botao.dataset.acao = acao;
  botao.dataset.id = identificador;
  botao.title = titulo;

  return botao;
}

function criarLinhaProduto(produto) {
  const linha = document.createElement('tr');
  const status = obterStatus(produto);
  const identificador = String(produto.id);

  linha.append(
    criarCelula(produto.nome ?? 'Produto sem nome'),
    criarCelula(obterNomeCategoria(produto)),
    criarCelula(formatarMoeda(Number(produto.preco ?? 0))),
    criarCelula(String(produto.estoque ?? 0)),
  );

  const celulaStatus = document.createElement('td');
  const indicadorStatus = document.createElement('span');

  indicadorStatus.className = `status status--${status.toLowerCase()}`;
  indicadorStatus.textContent = status === 'ACTIVE' ? 'Ativo' : 'Inativo';

  celulaStatus.append(indicadorStatus);
  linha.append(celulaStatus);

  linha.append(
    criarCelula(
      produto.createdAt || produto.created_at
        ? formatarData(produto.createdAt ?? produto.created_at)
        : '—',
    ),
  );

  const celulaAcoes = document.createElement('td');
  const grupoAcoes = document.createElement('div');

  grupoAcoes.className = 'acoes-tabela';

  grupoAcoes.append(
    criarBotao(
      'Editar',
      'botao botao--secundario botao--pequeno',
      'editar',
      identificador,
      'Editar produto',
    ),
    criarBotao(
      'Excluir',
      'botao botao--perigo botao--pequeno',
      'excluir',
      identificador,
      'Excluir produto',
    ),
  );

  celulaAcoes.append(grupoAcoes);
  linha.append(celulaAcoes);

  return linha;
}

function obterProdutosFiltrados() {
  const termo = elementos.campoBusca?.value.trim().toLocaleLowerCase('pt-BR') ?? '';
  const statusSelecionado = elementos.filtroStatus?.value ?? '';
  const categoriaSelecionada = elementos.filtroCategoria?.value ?? '';

  return produtos.filter((produto) => {
    const nome = String(produto.nome ?? '').toLocaleLowerCase('pt-BR');
    const descricao = String(produto.descricao ?? '').toLocaleLowerCase('pt-BR');
    const correspondeBusca = !termo || nome.includes(termo) || descricao.includes(termo);

    const status = obterStatus(produto);
    const correspondeStatus = !statusSelecionado || status === statusSelecionado;

    const categoriaId = obterCategoriaId(produto);
    const correspondeCategoria =
      !categoriaSelecionada || String(categoriaId) === String(categoriaSelecionada);

    return correspondeBusca && correspondeStatus && correspondeCategoria;
  });
}

function renderizarPaginacao(totalPaginas) {
  if (!elementos.paginacao) {
    return;
  }

  elementos.paginacao.replaceChildren();

  if (totalPaginas <= 1) {
    return;
  }

  const anterior = document.createElement('button');
  anterior.type = 'button';
  anterior.className = 'botao botao--secundario botao--pequeno';
  anterior.textContent = 'Anterior';
  anterior.disabled = paginaAtual <= 1;
  anterior.addEventListener('click', () => {
    paginaAtual -= 1;
    renderizarProdutos();
  });

  const indicador = document.createElement('span');
  indicador.textContent = `Página ${paginaAtual} de ${totalPaginas}`;

  const proxima = document.createElement('button');
  proxima.type = 'button';
  proxima.className = 'botao botao--secundario botao--pequeno';
  proxima.textContent = 'Próxima';
  proxima.disabled = paginaAtual >= totalPaginas;
  proxima.addEventListener('click', () => {
    paginaAtual += 1;
    renderizarProdutos();
  });

  elementos.paginacao.append(anterior, indicador, proxima);
}

function renderizarProdutos() {
  if (!elementos.tabela) {
    return;
  }

  const filtrados = obterProdutosFiltrados();
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / ITENS_POR_PAGINA));

  paginaAtual = Math.min(paginaAtual, totalPaginas);

  const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA;
  const pagina = filtrados.slice(inicio, inicio + ITENS_POR_PAGINA);

  limparEstado(elementos.tabela);
  elementos.tabela.replaceChildren();

  if (filtrados.length === 0) {
    exibirEstadoVazio(elementos.tabela, 'Nenhum produto encontrado.');
    renderizarPaginacao(0);
    return;
  }

  const fragmento = document.createDocumentFragment();

  pagina.forEach((produto) => {
    fragmento.append(criarLinhaProduto(produto));
  });

  elementos.tabela.append(fragmento);
  renderizarPaginacao(totalPaginas);
}

function preencherFiltroCategorias() {
  if (!elementos.filtroCategoria) {
    return;
  }

  const valorAtual = elementos.filtroCategoria.value;
  elementos.filtroCategoria.replaceChildren();

  const opcaoTodas = document.createElement('option');
  opcaoTodas.value = '';
  opcaoTodas.textContent = 'Todas as categorias';
  elementos.filtroCategoria.append(opcaoTodas);

  categorias.forEach((categoria) => {
    const opcao = document.createElement('option');
    opcao.value = categoria.id;
    opcao.textContent = categoria.nome;
    elementos.filtroCategoria.append(opcao);
  });

  elementos.filtroCategoria.value = valorAtual;
}

async function carregarProdutos() {
  if (!elementos.tabela) {
    return;
  }

  exibirCarregamento(elementos.tabela, 'Carregando produtos...');

  try {
    const resposta = await apiGet('/produtos');
    produtos = obterLista(resposta, 'produtos');
    renderizarProdutos();
  } catch (erro) {
    exibirEstadoErro(elementos.tabela, 'Não foi possível carregar os produtos.');
    notificarErro(erro.message || 'Erro ao carregar produtos.');
  }
}

async function carregarCategorias() {
  if (!elementos.filtroCategoria) {
    return;
  }

  try {
    const resposta = await apiGet('/categorias');
    categorias = obterLista(resposta, 'categorias');
    preencherFiltroCategorias();
  } catch (erro) {
    notificarErro(erro.message || 'Não foi possível carregar as categorias.');
  }
}

async function excluirProduto(identificador) {
  const produto = produtos.find((item) => String(item.id) === String(identificador));

  if (!produto) {
    notificarErro('Produto não encontrado.');
    return;
  }

  const confirmado = window.confirm(
    `Deseja realmente excluir o produto "${produto.nome}"?`,
  );

  if (!confirmado) {
    return;
  }

  try {
    await apiDelete(`/produtos/${identificador}`);
    notificarSucesso('Produto excluído com sucesso.');
    await carregarProdutos();
  } catch (erro) {
    notificarErro(erro.message || 'Não foi possível excluir o produto.');
  }
}

async function carregarIndicadores() {
  const elementosIndicadores = {
    produtos: document.querySelector('#total-produtos'),
    pedidos: document.querySelector('#total-pedidos'),
    pendentes: document.querySelector('#pedidos-pendentes'),
    usuarios: document.querySelector('#total-usuarios'),
  };

  const possuiIndicadores = Object.values(elementosIndicadores).some(
    (elemento) => elemento !== null,
  );

  if (!possuiIndicadores) {
    return;
  }

  try {
    const resposta = await apiGet('/relatorios/resumo');
    const resumo = resposta.resumo;

    elementosIndicadores.produtos.textContent =
      resumo.totalProdutos ?? 0;

    elementosIndicadores.pedidos.textContent =
      resumo.totalPedidos ?? 0;

    elementosIndicadores.pendentes.textContent =
      resumo.pedidosPendentes ?? 0;

    elementosIndicadores.usuarios.textContent =
      resumo.totalUsuarios ?? 0;
  } catch (erro) {
    notificarErro(
      erro.message || 'Não foi possível carregar os indicadores.',
    );
  }
}

function configurarEventos() {
  elementos.formularioBusca?.addEventListener('submit', (evento) => {
    evento.preventDefault();
    paginaAtual = 1;
    renderizarProdutos();
  });

  elementos.campoBusca?.addEventListener('input', () => {
    paginaAtual = 1;
    renderizarProdutos();
  });

  elementos.filtroStatus?.addEventListener('change', () => {
    paginaAtual = 1;
    renderizarProdutos();
  });

  elementos.filtroCategoria?.addEventListener('change', () => {
    paginaAtual = 1;
    renderizarProdutos();
  });

  elementos.botaoNovo?.addEventListener('click', () => {
    window.location.href = '/admin/produto-formulario.html';
  });

  elementos.tabela?.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button[data-acao]');

    if (!botao) {
      return;
    }

    const { acao, id } = botao.dataset;

    if (acao === 'editar') {
      window.location.href = `/admin/produto-formulario.html?id=${encodeURIComponent(id)}`;
      return;
    }

    if (acao === 'excluir') {
      excluirProduto(id);
    }
  });
}

async function inicializar() {
  try {
    await exigirAdministrador();
    configurarEventos();

    await Promise.all([
      carregarCategorias(),
      carregarProdutos(),
      carregarIndicadores(),
    ]);
  } catch {
    window.location.href = '/login.html';
  }
}

inicializar();
