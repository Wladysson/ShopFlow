/*
 * - Consultar as categorias cadastradas.
 * - Exibir a listagem no painel administrativo.
 * - Cadastrar novas categorias.
 * - Editar categorias existentes.
 * - Excluir categorias após confirmação.
 */

import { apiGet, apiPost, apiPut, apiDelete } from '../api.js';
import { exigirAdministrador } from '../auth.js';
import { notificarErro, notificarSucesso } from '../notificacoes.js';
import {
  exibirCarregamento,
  exibirEstadoErro,
  exibirEstadoVazio,
  limparEstado,
} from '../estado-tela.js';

// Reúne os elementos utilizados na listagem e no formulário de categorias.
const elementos = {
  tabela: document.querySelector(
    '#tabela-categorias tbody, #lista-categorias, [data-lista-categorias]',
  ),
  formulario: document.querySelector(
    '#form-categoria, #formulario-categoria, [data-form-categoria]',
  ),
  titulo: document.querySelector(
    '#titulo-formulario, #titulo-pagina, [data-titulo-formulario]',
  ),
  nome: document.querySelector('#nome, [name="nome"]'),
  descricao: document.querySelector('#descricao, [name="descricao"]'),
  status: document.querySelector('#status, [name="status"]'),
  botaoSalvar: document.querySelector(
    '#btn-salvar, [data-salvar-categoria], [type="submit"]',
  ),
  botaoCancelar: document.querySelector(
    '#btn-cancelar, [data-cancelar]',
  ),
  campoBusca: document.querySelector(
    '#busca, #pesquisa, [name="busca"], [data-busca]',
  ),
  formularioBusca: document.querySelector(
    '#form-busca, [data-form-busca]',
  ),
  mensagemErro: document.querySelector(
    '#mensagem-erro, [data-mensagem-erro]',
  ),
};

// Mantém os dados carregados e o estado atual do formulário.
let categorias = [];
let categoriaEmEdicao = null;
let salvando = false;

// Normaliza os diferentes formatos possíveis de resposta da API.
function obterLista(resposta) {
  if (Array.isArray(resposta)) {
    return resposta;
  }

  if (Array.isArray(resposta?.categorias)) {
    return resposta.categorias;
  }

  if (Array.isArray(resposta?.dados)) {
    return resposta.dados;
  }

  return [];
}

// Exibe mensagens de erro no formulário ou por notificação global.
function exibirErro(mensagem) {
  if (elementos.mensagemErro) {
    elementos.mensagemErro.textContent = mensagem;
    elementos.mensagemErro.hidden = false;
    return;
  }

  notificarErro(mensagem);
}

// Limpa mensagens de erro exibidas anteriormente.
function limparErro() {
  if (!elementos.mensagemErro) {
    return;
  }

  elementos.mensagemErro.textContent = '';
  elementos.mensagemErro.hidden = true;
}

// Atualiza o título e o botão conforme o modo do formulário.
function atualizarModoFormulario() {
  if (elementos.titulo) {
    elementos.titulo.textContent = categoriaEmEdicao
      ? 'Editar categoria'
      : 'Cadastrar categoria';
  }

  if (elementos.botaoSalvar) {
    elementos.botaoSalvar.textContent = categoriaEmEdicao
      ? 'Salvar alterações'
      : 'Cadastrar categoria';
  }
}

// Preenche os campos com os dados da categoria selecionada.
function preencherFormulario(categoria) {
  if (!elementos.formulario) {
    return;
  }

  elementos.nome.value = categoria.nome ?? '';
  elementos.descricao.value = categoria.descricao ?? '';

  if (elementos.status) {
    elementos.status.value =
      categoria.status ?? (categoria.ativo === false ? 'INACTIVE' : 'ACTIVE');
  }

  categoriaEmEdicao = categoria.id;
  atualizarModoFormulario();
  limparErro();

  elementos.formulario.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  });
}

// Restaura o formulário para o modo de criação de categoria.
function limparFormulario() {
  elementos.formulario?.reset();

  categoriaEmEdicao = null;

  atualizarModoFormulario();
  limparErro();
}

// Coleta os dados preenchidos pelo administrador.
function obterDadosFormulario() {
  return {
    nome: elementos.nome?.value.trim() ?? '',
    descricao: elementos.descricao?.value.trim() ?? '',
    ...(elementos.status
      ? { status: elementos.status.value || 'ACTIVE' }
      : {}),
  };
}

// Valida os dados básicos antes de enviá-los à API.
function validarDados(dados) {
  if (!dados.nome) {
    return 'Informe o nome da categoria.';
  }

  if (dados.nome.length < 2) {
    return 'O nome da categoria deve possuir pelo menos 2 caracteres.';
  }

  if (dados.nome.length > 100) {
    return 'O nome da categoria deve possuir no máximo 100 caracteres.';
  }

  if (dados.descricao.length > 500) {
    return 'A descrição deve possuir no máximo 500 caracteres.';
  }

  if (
    dados.status !== undefined &&
    !['ACTIVE', 'INACTIVE'].includes(dados.status)
  ) {
    return 'Selecione um status válido.';
  }

  return null;
}

// Cria uma célula de tabela utilizando textContent para evitar HTML não confiável.
function criarCelula(valor) {
  const celula = document.createElement('td');
  celula.textContent = valor ?? '—';

  return celula;
}

// Cria os botões de ação de cada categoria.
function criarBotaoAcao(texto, acao, categoriaId, classe) {
  const botao = document.createElement('button');

  botao.type = 'button';
  botao.className = classe;
  botao.textContent = texto;
  botao.dataset.acao = acao;
  botao.dataset.id = categoriaId;

  return botao;
}

// Constrói a linha da tabela correspondente a uma categoria.
function criarLinhaCategoria(categoria) {
  const linha = document.createElement('tr');
  const status = categoria.status ?? (categoria.ativo === false ? 'INACTIVE' : 'ACTIVE');

  linha.append(
    criarCelula(categoria.nome),
    criarCelula(categoria.descricao || 'Sem descrição'),
    criarCelula(status === 'ACTIVE' ? 'Ativa' : 'Inativa'),
  );

  const celulaAcoes = document.createElement('td');
  const grupoAcoes = document.createElement('div');

  grupoAcoes.className = 'acoes-tabela';

  grupoAcoes.append(
    criarBotaoAcao(
      'Editar',
      'editar',
      categoria.id,
      'botao botao--secundario botao--pequeno',
    ),
    criarBotaoAcao(
      'Excluir',
      'excluir',
      categoria.id,
      'botao botao--perigo botao--pequeno',
    ),
  );

  celulaAcoes.append(grupoAcoes);
  linha.append(celulaAcoes);

  return linha;
}

// Aplica a pesquisa pelo nome ou pela descrição da categoria.
function obterCategoriasFiltradas() {
  const termo = elementos.campoBusca?.value
    .trim()
    .toLocaleLowerCase('pt-BR') ?? '';

  if (!termo) {
    return categorias;
  }

  return categorias.filter((categoria) => {
    const nome = String(categoria.nome ?? '').toLocaleLowerCase('pt-BR');
    const descricao = String(categoria.descricao ?? '').toLocaleLowerCase('pt-BR');

    return nome.includes(termo) || descricao.includes(termo);
  });
}

// Renderiza a listagem após aplicar os filtros.
function renderizarCategorias() {
  if (!elementos.tabela) {
    return;
  }

  const filtradas = obterCategoriasFiltradas();

  limparEstado(elementos.tabela);
  elementos.tabela.replaceChildren();

  if (filtradas.length === 0) {
    exibirEstadoVazio(elementos.tabela, 'Nenhuma categoria encontrada.');
    return;
  }

  const fragmento = document.createDocumentFragment();

  filtradas.forEach((categoria) => {
    fragmento.append(criarLinhaCategoria(categoria));
  });

  elementos.tabela.append(fragmento);
}

// Consulta as categorias cadastradas no backend.
async function carregarCategorias() {
  if (elementos.tabela) {
    exibirCarregamento(elementos.tabela, 'Carregando categorias...');
  }

  try {
    const resposta = await apiGet('/categorias');

    categorias = obterLista(resposta);

    renderizarCategorias();
  } catch (erro) {
    if (elementos.tabela) {
      exibirEstadoErro(
        elementos.tabela,
        'Não foi possível carregar as categorias.',
      );
    }

    notificarErro(erro.message || 'Erro ao carregar categorias.');
  }
}

// Salva uma categoria nova ou atualiza a categoria selecionada.
async function salvarCategoria(evento) {
  evento.preventDefault();

  if (salvando) {
    return;
  }

  limparErro();

  const dados = obterDadosFormulario();
  const erroValidacao = validarDados(dados);

  if (erroValidacao) {
    exibirErro(erroValidacao);
    return;
  }

  salvando = true;

  if (elementos.botaoSalvar) {
    elementos.botaoSalvar.disabled = true;
    elementos.botaoSalvar.textContent = 'Salvando...';
  }

  try {
    if (categoriaEmEdicao) {
      await apiPut(`/categorias/${encodeURIComponent(categoriaEmEdicao)}`, dados);
      notificarSucesso('Categoria atualizada com sucesso.');
    } else {
      await apiPost('/categorias', dados);
      notificarSucesso('Categoria cadastrada com sucesso.');
    }

    limparFormulario();
    await carregarCategorias();
  } catch (erro) {
    exibirErro(erro.message || 'Não foi possível salvar a categoria.');
  } finally {
    salvando = false;

    if (elementos.botaoSalvar) {
      elementos.botaoSalvar.disabled = false;
      atualizarModoFormulario();
    }
  }
}

// Solicita confirmação antes de excluir uma categoria.
async function excluirCategoria(identificador) {
  const categoria = categorias.find(
    (item) => String(item.id) === String(identificador),
  );

  if (!categoria) {
    notificarErro('Categoria não encontrada.');
    return;
  }

  const confirmado = window.confirm(
    `Deseja realmente excluir a categoria "${categoria.nome}"?`,
  );

  if (!confirmado) {
    return;
  }

  try {
    await apiDelete(`/categorias/${encodeURIComponent(identificador)}`);

    notificarSucesso('Categoria excluída com sucesso.');

    if (String(categoriaEmEdicao) === String(identificador)) {
      limparFormulario();
    }

    await carregarCategorias();
  } catch (erro) {
    notificarErro(erro.message || 'Não foi possível excluir a categoria.');
  }
}

// Registra os eventos de formulário, pesquisa e ações da tabela.
function configurarEventos() {
  elementos.formulario?.addEventListener('submit', salvarCategoria);

  elementos.formularioBusca?.addEventListener('submit', (evento) => {
    evento.preventDefault();
    renderizarCategorias();
  });

  elementos.campoBusca?.addEventListener('input', renderizarCategorias);

  elementos.botaoCancelar?.addEventListener('click', limparFormulario);

  elementos.formulario?.addEventListener('input', limparErro);
  elementos.formulario?.addEventListener('change', limparErro);

  elementos.tabela?.addEventListener('click', (evento) => {
    const botao = evento.target.closest('button[data-acao]');

    if (!botao) {
      return;
    }

    const { acao, id } = botao.dataset;

    if (acao === 'editar') {
      const categoria = categorias.find(
        (item) => String(item.id) === String(id),
      );

      if (categoria) {
        preencherFormulario(categoria);
      }

      return;
    }

    if (acao === 'excluir') {
      excluirCategoria(id);
    }
  });
}

// Inicializa a página após verificar a autorização administrativa.
async function inicializar() {
  try {
    await exigirAdministrador();

    configurarEventos();
    atualizarModoFormulario();

    await carregarCategorias();
  } catch (erro) {
    if (erro.status === 401 || erro.status === 403) {
      window.location.href = '/login.html';
      return;
    }

    notificarErro(
      erro.message || 'Não foi possível inicializar o gerenciamento de categorias.',
    );
  }
}

inicializar();
