
/*
 * Serviço responsável pelas regras de negócio do módulo de produtos.
 *
 * Responsabilidades:
 * - Listar produtos com filtros e paginação.
 * - Consultar produtos pelo identificador.
 * - Criar produtos associados a categorias ativas.
 * - Atualizar dados cadastrais e estoque.
 * - Controlar a ativação e desativação de produtos.
 * - Converter valores monetários entre reais e centavos.
 *
 * Integrações:
 * - produto.repository.js: persistência no SQLite.
 * - categorias/categoria.repository.js: consulta de categorias.
 * - utils/dinheiro.js: conversão de valores monetários.
 * - utils/paginacao.js: cálculo dos metadados de paginação.
 * - utils/slug.js: geração de slugs.
 * - errors/: erros padronizados da aplicação.
 *
 * Segurança e integridade:
 * - Não permite associar produtos a categorias inexistentes ou inativas.
 * - Não permite preços iguais ou inferiores a zero.
 * - Não permite estoque negativo ou fracionado.
 * - Consultas públicas retornam somente produtos ativos.
 */

import produtoRepository from './produto.repository.js';
import categoriaRepository from '../categorias/categoria.repository.js';

import ErroConflito from '../../errors/erro-conflito.js';
import ErroNaoEncontrado from '../../errors/erro-nao-encontrado.js';
import ErroValidacao from '../../errors/erro-validacao.js';

import {
    converterParaCentavos,
    converterParaReais,
} from '../../utils/dinheiro.js';

import {
    obterPaginacao,
    criarMetadadosPaginacao,
} from '../../utils/paginacao.js';

import {
    gerarSlug,
    slugValido,
} from '../../utils/slug.js';

const STATUS_ATIVO = 'ACTIVE';
const STATUS_INATIVO = 'INACTIVE';

// Converte o registro do banco para o formato público da API.
function obterDadosPublicos(produto) {
    return {
        id: produto.id,
        categoriaId: produto.categoria_id,
        nome: produto.nome,
        descricao: produto.descricao,
        slug: produto.slug,
        preco: converterParaReais(produto.preco_centavos),
        estoque: produto.estoque,
        imagemUrl: produto.imagem_url,
        status: produto.status,
        categoria: produto.categoria_id
            ? {
                id: produto.categoria_id,
                nome: produto.categoria_nome,
                slug: produto.categoria_slug,
            }
            : null,
        criadoEm: produto.criado_em,
        atualizadoEm: produto.atualizado_em,
    };
}

// Valida e normaliza o identificador recebido pela rota.
function normalizarId(id) {
    const idNormalizado = Number(id);

    if (!Number.isSafeInteger(idNormalizado) || idNormalizado <= 0) {
        throw new ErroValidacao('O identificador do produto é inválido.');
    }

    return idNormalizado;
}

// Garante que o produto exista.
function obterProdutoExistente(id) {
    const produto = produtoRepository.buscarPorId(id);

    if (!produto) {
        throw new ErroNaoEncontrado('Produto não encontrado.');
    }

    return produto;
}

// Valida se a categoria existe e está ativa.
function validarCategoriaAtiva(categoriaId) {
    const id = Number(categoriaId);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ErroValidacao('A categoria informada é inválida.');
    }

    const categoria = categoriaRepository.buscarPorId(id);

    if (!categoria || categoria.status !== STATUS_ATIVO) {
        throw new ErroValidacao('A categoria informada não existe ou está inativa.');
    }

    return categoria;
}

// Gera um slug válido respeitando o limite definido no banco.
function gerarSlugProduto(nome) {
    const slug = gerarSlug(nome);

    if (!slug || slug.length < 2 || slug.length > 180 || !slugValido(slug)) {
        throw new ErroValidacao(
            'Não foi possível gerar um slug válido para este produto.'
        );
    }

    return slug;
}

// Verifica se outro produto já utiliza o slug informado.
function verificarDuplicidadeSlug(slug, idIgnorado = null) {
    const produtoExistente = produtoRepository.buscarPorSlug(slug);

    if (
        produtoExistente &&
        Number(produtoExistente.id) !== Number(idIgnorado)
    ) {
        throw new ErroConflito('Já existe um produto cadastrado com este nome.');
    }
}

// Valida e converte o preço informado em reais para centavos.
function normalizarPreco(preco) {
    if (
        typeof preco !== 'number' ||
        !Number.isFinite(preco) ||
        preco <= 0
    ) {
        throw new ErroValidacao('O preço deve ser um número maior que zero.');
    }

    try {
        const centavos = converterParaCentavos(preco);

        if (!Number.isSafeInteger(centavos) || centavos <= 0) {
            throw new ErroValidacao('O preço informado é inválido.');
        }

        return centavos;
    } catch (erro) {
        if (erro instanceof ErroValidacao) {
            throw erro;
        }

        throw new ErroValidacao('O preço informado é inválido.');
    }
}

// Normaliza os filtros da listagem.
function normalizarConsulta(consulta = {}) {
    try {
        const paginacao = obterPaginacao({
            pagina: consulta.pagina,
            limite: consulta.limite,
        });

        const filtros = {};

        if (consulta.busca) {
            filtros.busca = String(consulta.busca).trim();
        }

        if (consulta.categoriaId !== undefined) {
            const categoriaId = Number(consulta.categoriaId);

            if (!Number.isSafeInteger(categoriaId) || categoriaId <= 0) {
                throw new ErroValidacao('O identificador da categoria é inválido.');
            }

            filtros.categoriaId = categoriaId;
        }

        return {
            ...paginacao,
            filtros,
        };
    } catch (erro) {
        if (erro instanceof ErroValidacao) {
            throw erro;
        }

        throw new ErroValidacao('Os parâmetros de paginação são inválidos.');
    }
}

// Lista produtos ativos com filtros e paginação.
async function listar(consulta = {}) {
    const { pagina, limite, offset, filtros } = normalizarConsulta(consulta);

    const resultado = produtoRepository.listar({
        ...filtros,
        status: STATUS_ATIVO,
        limite,
        offset,
    });

    return {
        produtos: resultado.produtos.map(obterDadosPublicos),
        paginacao: criarMetadadosPaginacao(
            resultado.total,
            pagina,
            limite
        ),
    };
}

// Consulta os detalhes de um produto ativo.
async function obterPorId(id) {
    const produtoId = normalizarId(id);
    const produto = obterProdutoExistente(produtoId);

    if (produto.status !== STATUS_ATIVO) {
        throw new ErroNaoEncontrado('Produto não encontrado.');
    }

    return obterDadosPublicos(produto);
}

// Cria um novo produto.
async function criar(dados) {
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
        throw new ErroValidacao('Os dados do produto são inválidos.');
    }

    const categoriaId = Number(dados.categoriaId);

    validarCategoriaAtiva(categoriaId);

    const nome = dados.nome.trim();
    const slug = gerarSlugProduto(nome);

    verificarDuplicidadeSlug(slug);

    const precoCentavos = normalizarPreco(dados.preco);

    const produto = produtoRepository.criar({
        categoria_id: categoriaId,
        nome,
        descricao: dados.descricao?.trim() || null,
        slug,
        preco_centavos: precoCentavos,
        estoque: dados.estoque,
        imagem_url: dados.imagemUrl || null,
        status: STATUS_ATIVO,
    });

    return obterDadosPublicos(produto);
}

// Atualiza os dados cadastrais de um produto.
async function atualizar(id, dados) {
    const produtoId = normalizarId(id);
    const produtoAtual = obterProdutoExistente(produtoId);

    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
        throw new ErroValidacao('Os dados do produto são inválidos.');
    }

    const atualizacao = {};

    if (dados.categoriaId !== undefined) {
        const categoriaId = Number(dados.categoriaId);

        validarCategoriaAtiva(categoriaId);
        atualizacao.categoria_id = categoriaId;
    }

    if (dados.nome !== undefined) {
        const nome = dados.nome.trim();
        const slug = gerarSlugProduto(nome);

        verificarDuplicidadeSlug(slug, produtoId);

        atualizacao.nome = nome;
        atualizacao.slug = slug;
    }

    if (dados.descricao !== undefined) {
        atualizacao.descricao = dados.descricao.trim() || null;
    }

    if (dados.preco !== undefined) {
        atualizacao.preco_centavos = normalizarPreco(dados.preco);
    }

    if (dados.estoque !== undefined) {
        atualizacao.estoque = dados.estoque;
    }

    if (dados.imagemUrl !== undefined) {
        atualizacao.imagem_url = dados.imagemUrl || null;
    }

    if (Object.keys(atualizacao).length === 0) {
        return obterDadosPublicos(produtoAtual);
    }

    const produtoAtualizado = produtoRepository.atualizar(
        produtoId,
        atualizacao
    );

    if (!produtoAtualizado) {
        throw new ErroNaoEncontrado('Produto não encontrado.');
    }

    return obterDadosPublicos(produtoAtualizado);
}

// Ativa ou desativa um produto sem excluir seu registro.
async function alterarStatus(id, ativo) {
    const produtoId = normalizarId(id);
    const produtoAtual = obterProdutoExistente(produtoId);

    if (typeof ativo !== 'boolean') {
        throw new ErroValidacao(
            'O status deve ser informado como verdadeiro ou falso.'
        );
    }

    const novoStatus = ativo ? STATUS_ATIVO : STATUS_INATIVO;

    if (produtoAtual.status === novoStatus) {
        return obterDadosPublicos(produtoAtual);
    }

    const produtoAtualizado = produtoRepository.alterarStatus(
        produtoId,
        novoStatus
    );

    if (!produtoAtualizado) {
        throw new ErroNaoEncontrado('Produto não encontrado.');
    }

    return obterDadosPublicos(produtoAtualizado);
}

export default {
    listar,
    obterPorId,
    criar,
    atualizar,
    alterarStatus,
};
