
/**
 * Serviço do carrinho de compras.
 *
 * Responsabilidades:
 * - Gerenciar o carrinho associado ao usuário autenticado.
 * - Validar a disponibilidade e o estoque dos produtos.
 * - Controlar adição, atualização, remoção e limpeza de itens.
 * - Calcular quantidades e valores utilizando centavos.
 *
 * Integrações:
 * - carrinho.repository.js: persistência do carrinho e dos itens.
 * - produto.repository.js: consulta dos produtos e seus estoques.
 * - errors/: erros padronizados da aplicação.
 *
 * Os valores monetários são retornados em reais para a API,
 * mas os cálculos internos são realizados em centavos.
 */

import carrinhoRepository from './carrinho.repository.js';
import produtoRepository from '../produtos/produto.repository.js';

import ErroConflito from '../../errors/erro-conflito.js';
import ErroNaoEncontrado from '../../errors/erro-nao-encontrado.js';
import ErroValidacao from '../../errors/erro-validacao.js';

import { converterParaReais } from '../../utils/dinheiro.js';

// Converte identificadores recebidos em números inteiros positivos.
function normalizarId(valor, campo = 'identificador') {
    const id = Number(valor);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ErroValidacao(`O ${campo} informado é inválido.`);
    }

    return id;
}

// Garante que o produto esteja disponível para compra.
function validarProdutoDisponivel(produto) {
    if (!produto) {
        throw new ErroNaoEncontrado('O produto solicitado não foi encontrado.');
    }

    if (produto.status !== 'ACTIVE') {
        throw new ErroConflito('O produto não está disponível para compra.');
    }

    if (!Number.isSafeInteger(produto.estoque) || produto.estoque <= 0) {
        throw new ErroConflito('O produto não possui estoque disponível.');
    }
}

// Verifica se a quantidade solicitada cabe no estoque disponível.
function validarEstoque(quantidade, estoque) {
    if (quantidade > estoque) {
        throw new ErroConflito(
            `Estoque insuficiente. Quantidade disponível: ${estoque}.`,
        );
    }
}

// Converte uma linha do banco para o formato público da API.
function mapearItem(item) {
    const precoCentavos = Number(item.preco_centavos);
    const quantidade = Number(item.quantidade);
    const subtotalCentavos = precoCentavos * quantidade;

    return {
        id: item.id,
        produtoId: item.produto_id,
        nome: item.produto_nome,
        descricao: item.produto_descricao,
        imagemUrl: item.imagem_url,
        preco: converterParaReais(precoCentavos),
        quantidade,
        estoque: item.estoque,
        subtotal: converterParaReais(subtotalCentavos),
    };
}

// Monta a representação pública do carrinho.
function mapearCarrinho(carrinho, itensBanco) {
    const itens = itensBanco.map(mapearItem);

    const subtotalCentavos = itensBanco.reduce((total, item) => {
        return total + Number(item.preco_centavos) * Number(item.quantidade);
    }, 0);

    const quantidadeItens = itens.reduce((total, item) => {
        return total + item.quantidade;
    }, 0);

    return {
        id: carrinho.id,
        status: carrinho.status,
        itens,
        quantidadeItens,
        subtotal: converterParaReais(subtotalCentavos),
        frete: 0,
        total: converterParaReais(subtotalCentavos),
        criadoEm: carrinho.criado_em,
        atualizadoEm: carrinho.atualizado_em,
    };
}

// Obtém o carrinho e seus itens atualizados.
function obterCarrinhoCompleto(usuarioId) {
    const carrinho = carrinhoRepository.obterOuCriar(usuarioId);
    const itens = carrinhoRepository.listarItens(carrinho.id);

    return mapearCarrinho(carrinho, itens);
}

// Retorna o carrinho do usuário autenticado.
async function obter(usuarioId) {
    const idUsuario = normalizarId(usuarioId, 'identificador do usuário');

    return obterCarrinhoCompleto(idUsuario);
}

// Adiciona um produto ao carrinho ou incrementa sua quantidade.
async function adicionarItem(usuarioId, dados) {
    const idUsuario = normalizarId(usuarioId, 'identificador do usuário');
    const produtoId = normalizarId(dados.produtoId, 'identificador do produto');
    const quantidade = Number(dados.quantidade);

    const produto = produtoRepository.buscarPorId(produtoId);

    validarProdutoDisponivel(produto);

    const carrinho = carrinhoRepository.obterOuCriar(idUsuario);

    const quantidadeAtual = carrinhoRepository.obterQuantidadeProduto(
        carrinho.id,
        produtoId,
    );

    validarEstoque(quantidadeAtual + quantidade, produto.estoque);

    carrinhoRepository.adicionarItem(
        carrinho.id,
        produtoId,
        quantidade,
    );

    return obterCarrinhoCompleto(idUsuario);
}

// Atualiza a quantidade de um item existente.
async function atualizarQuantidade(usuarioId, itemId, quantidade) {
    const idUsuario = normalizarId(usuarioId, 'identificador do usuário');
    const idItem = normalizarId(itemId, 'identificador do item');
    const novaQuantidade = Number(quantidade);

    const carrinho = carrinhoRepository.obterOuCriar(idUsuario);

    const item = carrinhoRepository.buscarItemPorId(carrinho.id, idItem);

    if (!item) {
        throw new ErroNaoEncontrado('O item não foi encontrado no carrinho.');
    }

    const produto = produtoRepository.buscarPorId(item.produto_id);

    validarProdutoDisponivel(produto);
    validarEstoque(novaQuantidade, produto.estoque);

    carrinhoRepository.atualizarQuantidade(
        carrinho.id,
        idItem,
        novaQuantidade,
    );

    return obterCarrinhoCompleto(idUsuario);
}

// Remove um item específico do carrinho.
async function removerItem(usuarioId, itemId) {
    const idUsuario = normalizarId(usuarioId, 'identificador do usuário');
    const idItem = normalizarId(itemId, 'identificador do item');

    const carrinho = carrinhoRepository.obterOuCriar(idUsuario);

    const item = carrinhoRepository.buscarItemPorId(carrinho.id, idItem);

    if (!item) {
        throw new ErroNaoEncontrado('O item não foi encontrado no carrinho.');
    }

    carrinhoRepository.removerItem(carrinho.id, idItem);

    return obterCarrinhoCompleto(idUsuario);
}

// Remove todos os itens do carrinho do usuário.
async function limpar(usuarioId) {
    const idUsuario = normalizarId(usuarioId, 'identificador do usuário');

    const carrinho = carrinhoRepository.obterOuCriar(idUsuario);

    carrinhoRepository.limpar(carrinho.id);

    return obterCarrinhoCompleto(idUsuario);
}

export {
    obter,
    adicionarItem,
    atualizarQuantidade,
    removerItem,
    limpar,
};

export default {
    obter,
    adicionarItem,
    atualizarQuantidade,
    removerItem,
    limpar,
};
