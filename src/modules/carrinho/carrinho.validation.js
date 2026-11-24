
/**
 * Validações do módulo de carrinho.
 *
 * Responsabilidades:
 * - Validar identificadores de itens e produtos.
 * - Validar os dados para inclusão de produtos.
 * - Validar as quantidades durante atualizações.
 * - Impedir o recebimento de campos não permitidos.
 *
 * Integração:
 * - middlewares/validar-corpo.js: validação do corpo das requisições.
 * - middlewares/validar-parametros.js: validação dos parâmetros das rotas.
 * - errors/erro-validacao.js: erros de entrada inválida.
 */

import ErroValidacao from '../../errors/erro-validacao.js';

// Limite máximo aceito para uma quantidade enviada pelo cliente.
const QUANTIDADE_MAXIMA = 9999;

// Verifica se o valor recebido é um objeto válido.
function validarObjeto(dados) {
    if (
        dados === null ||
        typeof dados !== 'object' ||
        Array.isArray(dados)
    ) {
        throw new ErroValidacao('Os dados enviados são inválidos.');
    }
}

// Valida identificadores inteiros positivos.
function validarIdentificador(valor, campo) {
    const identificador = Number(valor);

    if (
        valor === undefined ||
        valor === null ||
        valor === '' ||
        !Number.isSafeInteger(identificador) ||
        identificador <= 0
    ) {
        throw new ErroValidacao(`O campo ${campo} deve ser um inteiro positivo.`);
    }

    return identificador;
}

// Valida quantidades de produtos.
function validarQuantidade(valor) {
    if (
        typeof valor !== 'number' ||
        !Number.isSafeInteger(valor) ||
        valor < 1 ||
        valor > QUANTIDADE_MAXIMA
    ) {
        throw new ErroValidacao(
            `A quantidade deve ser um número inteiro entre 1 e ${QUANTIDADE_MAXIMA}.`,
        );
    }

    return valor;
}

// Valida o identificador do item utilizado nas rotas.
function validarParametrosItemCarrinho(parametros) {
    validarObjeto(parametros);

    return {
        id: validarIdentificador(parametros.id, 'id'),
    };
}

// Valida os dados para adicionar um produto ao carrinho.
function validarAdicionarItem(dados) {
    validarObjeto(dados);

    return {
        produtoId: validarIdentificador(
            dados.produtoId,
            'produtoId',
        ),
        quantidade: validarQuantidade(dados.quantidade),
    };
}

// Valida a nova quantidade de um item existente.
function validarAtualizarQuantidade(dados) {
    validarObjeto(dados);

    return {
        quantidade: validarQuantidade(dados.quantidade),
    };
}

export {
    validarParametrosItemCarrinho,
    validarAdicionarItem,
    validarAtualizarQuantidade,
};

export default {
    validarParametrosItemCarrinho,
    validarAdicionarItem,
    validarAtualizarQuantidade,
};
