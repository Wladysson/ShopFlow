/**
 * Comportamento do formulario.
 * Camada: frontend / adm.
 */

import { apiGet, apiPost, apiPut } from '../api.js';
import { exigirAdministrador } from '../auth.js';
import {
  validarCampoObrigatorio,
  validarPreco,
  validarIdentificador,
} from '../validacoes.js';
import { notificarErro, notificarSucesso } from '../notificacoes.js';
import {
  exibirCarregamento,
  exibirEstadoErro,
  limparEstado,
} from '../estado-tela.js';

// Identifica se o formulário está criando ou editando um produto.
const parametros = new URLSearchParams(window.location.search);
const produtoId = parametros.get('id');

// Centraliza as referências aos elementos utilizados pela página.
const elementos = {
  formulario: document.querySelector(
    '#form-produto, #formulario-produto, [data-form-produto]',
  ),
  titulo: document.querySelector(
    '#titulo-formulario, #titulo-pagina, [data-titulo-formulario]',
  ),
  nome: document.querySelector('#nome, [name="nome"]'),
  descricao: document.querySelector('#descricao, [name="descricao"]'),
  preco: document.querySelector('#preco, [name="preco"]'),
  estoque: document.querySelector('#estoque, [name="estoque"]'),
  categoria: document.querySelector(
    '#categoriaId, #categoria, [name="categoriaId"]',
  ),
  imagemUrl: document.querySelector(
    '#imagemUrl, #imagem-url, [name="imagemUrl"], [name="imagem_url"]',
  ),
  status: document.querySelector('#status, [name="status"]'),
  botaoSalvar: document.querySelector(
    '#btn-salvar, [data-salvar-produto], [type="submit"]',
  ),
  botaoCancelar: document.querySelector('#btn-cancelar, [data-cancelar]'),
  mensagemErro: document.querySelector(
    '#mensagem-erro, [data-mensagem-erro]',
  ),
};

let salvando = false;

// Normaliza diferentes formatos de resposta da API.
function obterProduto(resposta) {
  return resposta?.produto ?? resposta?.dados ?? resposta;
}

// Extrai a lista de categorias retornada pela API.
function obterCategorias(resposta) {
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

// Exibe erros no próprio formulário ou utiliza as notificações globais.
function exibirErro(mensagem) {
  if (elementos.mensagemErro) {
    elementos.mensagemErro.textContent = mensagem;
    elementos.mensagemErro.hidden = false;
    return;
  }

  notificarErro(mensagem);
}

// Remove mensagens de erro anteriores.
function limparErro() {
  if (!elementos.mensagemErro) {
    return;
  }

  elementos.mensagemErro.textContent = '';
  elementos.mensagemErro.hidden = true;
}

// Preenche o seletor com as categorias disponíveis.
function preencherCategorias(categorias, categoriaSelecionada = '') {
  if (!elementos.categoria) {
    return;
  }

  elementos.categoria.replaceChildren();

  const opcaoInicial = document.createElement('option');
  opcaoInicial.value = '';
  opcaoInicial.textContent = 'Selecione uma categoria';

  elementos.categoria.append(opcaoInicial);

  categorias.forEach((categoria) => {
    const opcao = document.createElement('option');

    opcao.value = categoria.id;
    opcao.textContent = categoria.nome;

    elementos.categoria.append(opcao);
  });

  elementos.categoria.value = String(categoriaSelecionada ?? '');
}

// Preenche os campos quando o usuário está editando um produto existente.
function preencherFormulario(produto) {
  elementos.nome.value = produto.nome ?? '';
  elementos.descricao.value = produto.descricao ?? '';
  elementos.preco.value = produto.preco ?? '';
  elementos.estoque.value = produto.estoque ?? 0;

  elementos.categoria.value = String(
    produto.categoriaId ??
      produto.categoria_id ??
      produto.categoria?.id ??
      '',
  );

  if (elementos.imagemUrl) {
    elementos.imagemUrl.value =
      produto.imagemUrl ?? produto.imagem_url ?? '';
  }

  if (elementos.status) {
    elementos.status.value =
      produto.status ?? (produto.ativo === false ? 'INACTIVE' : 'ACTIVE');
  }
}

// Monta o objeto que será enviado para a API.
function obterDadosFormulario() {
  return {
    nome: elementos.nome.value.trim(),
    descricao: elementos.descricao.value.trim(),
    preco: Number(elementos.preco.value),
    estoque: Number(elementos.estoque.value),
    categoriaId: Number(elementos.categoria.value),
    imagemUrl: elementos.imagemUrl?.value.trim() || null,
    status: elementos.status?.value || 'ACTIVE',
  };
}

// Valida os dados antes de realizar qualquer requisição de gravação.
function validarDados(dados) {
  if (!validarCampoObrigatorio(dados.nome)) {
    return 'Informe o nome do produto.';
  }

  if (!validarCampoObrigatorio(dados.descricao)) {
    return 'Informe a descrição do produto.';
  }

  if (
    !Number.isFinite(dados.preco) ||
    !validarPreco(dados.preco) ||
    dados.preco <= 0
  ) {
    return 'Informe um preço maior que zero.';
  }

  // O estoque aceita zero, mas não aceita valores negativos ou decimais.
  if (!Number.isSafeInteger(dados.estoque) || dados.estoque < 0) {
    return 'Informe uma quantidade de estoque válida.';
  }

  if (!validarIdentificador(dados.categoriaId)) {
    return 'Selecione uma categoria válida.';
  }

  if (!['ACTIVE', 'INACTIVE'].includes(dados.status)) {
    return 'Selecione um status válido.';
  }

  return null;
}

// Carrega as categorias necessárias para o cadastro e a edição.
async function carregarCategorias() {
  const resposta = await apiGet('/categorias');
  const categorias = obterCategorias(resposta);

  preencherCategorias(categorias);
}

// Busca os dados do produto selecionado para edição.
async function carregarProduto() {
  if (!produtoId) {
    return;
  }

  const identificador = Number(produtoId);

  if (!validarIdentificador(identificador)) {
    throw new Error('Identificador de produto inválido.');
  }

  const resposta = await apiGet(
    `/produtos/${encodeURIComponent(produtoId)}`,
  );

  const produto = obterProduto(resposta);

  if (!produto || !produto.id) {
    throw new Error('Produto não encontrado.');
  }

  preencherFormulario(produto);

  if (elementos.titulo) {
    elementos.titulo.textContent = 'Editar produto';
  }

  if (elementos.botaoSalvar) {
    elementos.botaoSalvar.textContent = 'Salvar alterações';
  }
}

// Controla o estado visual do botão durante a gravação.
function definirEstadoSalvamento(ativo) {
  if (!elementos.botaoSalvar) {
    return;
  }

  elementos.botaoSalvar.disabled = ativo;

  if (ativo) {
    elementos.botaoSalvar.textContent = 'Salvando...';
    return;
  }

  elementos.botaoSalvar.textContent = produtoId
    ? 'Salvar alterações'
    : 'Cadastrar produto';
}

// Envia os dados para criação ou atualização do produto.
async function salvarProduto(evento) {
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
  definirEstadoSalvamento(true);

  try {
    if (produtoId) {
      await apiPut(`/produtos/${encodeURIComponent(produtoId)}`, dados);
      notificarSucesso('Produto atualizado com sucesso.');
    } else {
      await apiPost('/produtos', dados);
      notificarSucesso('Produto cadastrado com sucesso.');
    }

    // Retorna à listagem após a confirmação da API.
    window.location.href = '/admin/produtos.html';
  } catch (erro) {
    exibirErro(erro.message || 'Não foi possível salvar o produto.');
  } finally {
    salvando = false;
    definirEstadoSalvamento(false);
  }
}

// Registra os eventos de interação do formulário.
function configurarEventos() {
  elementos.formulario.addEventListener('submit', salvarProduto);

  elementos.botaoCancelar?.addEventListener('click', () => {
    window.location.href = '/admin/produtos.html';
  });

  elementos.formulario.addEventListener('input', limparErro);
  elementos.formulario.addEventListener('change', limparErro);
}

// Inicializa a página somente após confirmar a permissão administrativa.
async function inicializar() {
  try {
    await exigirAdministrador();

    if (!elementos.formulario) {
      throw new Error('Formulário de produto não encontrado.');
    }

    configurarEventos();

    if (elementos.titulo && !produtoId) {
      elementos.titulo.textContent = 'Cadastrar produto';
    }

    exibirCarregamento(elementos.formulario, 'Carregando formulário...');

    await carregarCategorias();

    if (produtoId) {
      await carregarProduto();
    }

    limparEstado(elementos.formulario);
  } catch (erro) {
    if (erro.status === 401 || erro.status === 403) {
      window.location.href = '/login.html';
      return;
    }

    if (elementos.formulario) {
      exibirEstadoErro(elementos.formulario, erro.message);
    }

    notificarErro(
      erro.message || 'Não foi possível inicializar o formulário.',
    );
  }
}

inicializar();
