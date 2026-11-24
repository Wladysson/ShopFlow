
/**
 * Validações do módulo de pedidos.
 *
 * Responsabilidades:
 * - Validar identificadores dos pedidos.
 * - Validar filtros de consulta e paginação.
 * - Validar os dados recebidos na criação de pedidos.
 * - Validar os status permitidos para atualização.
 * - Impedir campos adicionais não previstos no contrato da API.
 *
 * Integração:
 * - middlewares/validar-corpo.js: validação dos corpos.
 * - middlewares/validar-parametros.js: validação dos parâmetros.
 * - middlewares/validar-consulta.js: validação das consultas.
 * - errors/erro-validacao.js: erros de entrada inválida.
 */

import ErroValidacao from '../../errors/erro-validacao.js';

const STATUS_PEDIDO = Object.freeze([
    'PENDING',
    'PAID',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
]);

const QUANTIDADE_MAXIMA = 9999;
const LIMITE_ITENS_PEDIDO = 100;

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

// Impede o recebimento de propriedades não previstas.
function validarCamposPermitidos(dados, camposPermitidos) {
    const camposInvalidos = Object.keys(dados).filter(
        (campo) => !camposPermitidos.includes(campo),
    );

    if (camposInvalidos.length > 0) {
        throw new ErroValidacao(
            'A requisição contém campos não permitidos.',
            camposInvalidos.map((campo) => ({
                campo,
                mensagem: 'Campo não permitido.',
            })),
        );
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
        throw new ErroValidacao(
            `O campo ${campo} deve ser um inteiro positivo.`,
        );
    }

    return identificador;
}

// Valida uma quantidade de produtos.
function validarQuantidade(valor, campo) {
    if (
        typeof valor !== 'number' ||
        !Number.isSafeInteger(valor) ||
        valor < 1 ||
        valor > QUANTIDADE_MAXIMA
    ) {
        throw new ErroValidacao(
            `O campo ${campo} deve ser um inteiro entre 1 e ${QUANTIDADE_MAXIMA}.`,
        );
    }

    return valor;
}

// Valida os parâmetros de identificação do pedido.
function validarParametrosPedido(parametros) {
    validarObjeto(parametros);

    return {
        id: validarIdentificador(parametros.id, 'id'),
    };
}

// Converte parâmetros numéricos da consulta.
function converterParametroNumerico(valor, campo) {
    if (valor === undefined) {
        return undefined;
    }

    if (
        typeof valor !== 'string' &&
        typeof valor !== 'number'
    ) {
        throw new ErroValidacao(`O parâmetro ${campo} é inválido.`);
    }

    if (String(valor).trim() === '') {
        throw new ErroValidacao(`O parâmetro ${campo} é inválido.`);
    }

    const numero = Number(valor);

    if (!Number.isSafeInteger(numero) || numero < 1) {
        throw new ErroValidacao(
            `O parâmetro ${campo} deve ser um inteiro positivo.`,
        );
    }

    return numero;
}

// Valida filtros e paginação da listagem.
function validarConsultaPedidos(consulta) {
    validarObjeto(consulta);

    validarCamposPermitidos(
        consulta,
        ['pagina', 'limite', 'status'],
    );

    const pagina = converterParametroNumerico(
        consulta.pagina,
        'pagina',
    );

    const limite = converterParametroNumerico(
        consulta.limite,
        'limite',
    );

    let status;

    if (consulta.status !== undefined) {
        if (
            typeof consulta.status !== 'string' ||
            !STATUS_PEDIDO.includes(consulta.status)
        ) {
            throw new ErroValidacao('O filtro de status é inválido.');
        }

        status = consulta.status;
    }

    return {
        ...(pagina !== undefined && { pagina }),
        ...(limite !== undefined && { limite }),
        ...(status !== undefined && { status }),
    };
}

// Valida os itens enviados na criação do pedido.
function validarItens(itens) {
    if (!Array.isArray(itens) || itens.length === 0) {
        throw new ErroValidacao(
            'O pedido deve possuir pelo menos um item.',
        );
    }

    if (itens.length > LIMITE_ITENS_PEDIDO) {
        throw new ErroValidacao(
            `O pedido pode possuir no máximo ${LIMITE_ITENS_PEDIDO} itens.`,
        );
    }

    const produtosEncontrados = new Set();

    return itens.map((item, indice) => {
        validarObjeto(item);

        validarCamposPermitidos(
            item,
            ['produtoId', 'quantidade'],
        );

        const produtoId = validarIdentificador(
            item.produtoId,
            `itens[${indice}].produtoId`,
        );

        const quantidade = validarQuantidade(
            item.quantidade,
            `itens[${indice}].quantidade`,
        );

        if (produtosEncontrados.has(produtoId)) {
            throw new ErroValidacao(
                'O mesmo produto não pode aparecer mais de uma vez no pedido.',
            );
        }

        produtosEncontrados.add(produtoId);

        return {
            produtoId,
            quantidade,
        };
    });
}

// Valida os dados para criação de um pedido.
function validarCriacaoPedido(dados) {
    validarObjeto(dados);

    validarCamposPermitidos(
        dados,
        ['enderecoId', 'itens'],
    );

    return {
        enderecoId: validarIdentificador(
            dados.enderecoId,
            'enderecoId',
        ),
        itens: validarItens(dados.itens),
    };
}

// Valida a atualização administrativa do status.
function validarAtualizacaoStatusPedido(dados) {
    validarObjeto(dados);

    validarCamposPermitidos(dados, ['status']);

    if (
        typeof dados.status !== 'string' ||
        !STATUS_PEDIDO.includes(dados.status)
    ) {
        throw new ErroValidacao(
            'O status informado não é válido.',
        );
    }

    return {
        status: dados.status,
    };
}

export {
    validarParametrosPedido,
    validarConsultaPedidos,
    validarCriacaoPedido,
    validarAtualizacaoStatusPedido,
};

export default {
    validarParametrosPedido,
    validarConsultaPedidos,
    validarCriacaoPedido,
    validarAtualizacaoStatusPedido,
};
