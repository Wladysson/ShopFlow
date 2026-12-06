
/**
 * Valida os parâmetros de consulta dos relatórios administrativos.
 *
 * Responsabilidades:
 * - Validar os filtros utilizados no relatório de vendas.
 * - Validar os filtros utilizados no relatório de produtos.
 * - Validar parâmetros de paginação.
 * - Normalizar os valores recebidos pela API.
 *
 * Integrações:
 * - relatorio.routes.js: disponibilização das funções de validação.
 * - validar-consulta.js: execução da validação antes dos controllers.
 * - erro-validacao.js: representação de parâmetros inválidos.
 */

import ErroValidacao from '../../errors/erro-validacao.js';

// Status de pedidos permitidos nos filtros do relatório de vendas.
const STATUS_PEDIDO_VALIDOS = Object.freeze([
    'PENDING',
    'PAID',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
]);

// Limite máximo de registros por página.
const LIMITE_MAXIMO = 100;

// Quantidade máxima de caracteres permitida para a busca.
const TAMANHO_MAXIMO_BUSCA = 100;

/**
 * Verifica se os parâmetros recebidos possuem uma estrutura válida.
 * @param {object} consulta
 * @returns {object}
 * @throws {ErroValidacao}
 */
function validarObjetoConsulta(consulta) {
    if (
        consulta === null ||
        typeof consulta !== 'object' ||
        Array.isArray(consulta)
    ) {
        throw new ErroValidacao(
            'Os parâmetros de consulta devem ser um objeto válido.'
        );
    }

    return consulta;
}

/**
 * Valida e normaliza um parâmetro inteiro positivo.
 * @param {string|number|undefined} valor
 * @param {string} campo
 * @param {number} maximo
 * @returns {number|undefined}
 * @throws {ErroValidacao}
 */
function validarInteiroPositivo(valor, campo, maximo = Number.MAX_SAFE_INTEGER) {
    if (valor === undefined || valor === null || valor === '') {
        return undefined;
    }

    const texto = String(valor).trim();

    if (!/^\d+$/.test(texto)) {
        throw new ErroValidacao(
            `O campo ${campo} deve conter um número inteiro positivo.`
        );
    }

    const numero = Number(texto);

    if (
        !Number.isSafeInteger(numero) ||
        numero <= 0 ||
        numero > maximo
    ) {
        throw new ErroValidacao(
            `O campo ${campo} deve ser um número entre 1 e ${maximo}.`
        );
    }

    return numero;
}

/**
 * Valida uma data no formato AAAA-MM-DD.
 * Também verifica se o dia existe no calendário.
 * @param {string|undefined} valor
 * @param {string} campo
 * @returns {string|undefined}
 * @throws {ErroValidacao}
 */
function validarData(valor, campo) {
    if (valor === undefined || valor === null || valor === '') {
        return undefined;
    }

    if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
        throw new ErroValidacao(
            `O campo ${campo} deve estar no formato AAAA-MM-DD.`
        );
    }

    const [ano, mes, dia] = valor.split('-').map(Number);

    const data = new Date(Date.UTC(ano, mes - 1, dia));

    const dataValida =
        data.getUTCFullYear() === ano &&
        data.getUTCMonth() === mes - 1 &&
        data.getUTCDate() === dia;

    if (!dataValida) {
        throw new ErroValidacao(
            `O campo ${campo} deve conter uma data válida.`
        );
    }

    return valor;
}

/**
 * Valida os parâmetros de paginação.
 * @param {object} consulta
 * @returns {{pagina: number|undefined, limite: number|undefined}}
 * @throws {ErroValidacao}
 */
function validarPaginacao(consulta) {
    return {
        pagina: validarInteiroPositivo(consulta.pagina, 'pagina'),
        limite: validarInteiroPositivo(
            consulta.limite,
            'limite',
            LIMITE_MAXIMO
        ),
    };
}

/**
 * Valida o status utilizado no relatório de vendas.
 * @param {string|undefined} valor
 * @returns {string|undefined}
 * @throws {ErroValidacao}
 */
function validarStatus(valor) {
    if (valor === undefined || valor === null || valor === '') {
        return undefined;
    }

    if (typeof valor !== 'string') {
        throw new ErroValidacao(
            'O status informado para o relatório é inválido.'
        );
    }

    const status = valor.trim().toUpperCase();

    if (!STATUS_PEDIDO_VALIDOS.includes(status)) {
        throw new ErroValidacao(
            'O status informado para o relatório é inválido.'
        );
    }

    return status;
}

/**
 * Valida os filtros de intervalo de datas das vendas.
 * @param {object} consulta
 * @returns {{dataInicio: string|undefined, dataFim: string|undefined}}
 * @throws {ErroValidacao}
 */
function validarIntervaloDatas(consulta) {
    const dataInicio = validarData(
        consulta.dataInicio,
        'dataInicio'
    );

    const dataFim = validarData(
        consulta.dataFim,
        'dataFim'
    );

    if (dataInicio && dataFim && dataInicio > dataFim) {
        throw new ErroValidacao(
            'A data inicial não pode ser posterior à data final.'
        );
    }

    return {
        dataInicio,
        dataFim,
    };
}

/**
 * Valida e normaliza os parâmetros do relatório de vendas.
 * @param {object} consulta
 * @returns {object}
 * @throws {ErroValidacao}
 */
function validarConsultaVendas(consulta) {
    validarObjetoConsulta(consulta);

    const paginacao = validarPaginacao(consulta);
    const intervalo = validarIntervaloDatas(consulta);

    return {
        ...paginacao,
        ...intervalo,
        status: validarStatus(consulta.status),
    };
}

/**
 * Valida e normaliza os parâmetros do relatório de produtos.
 * @param {object} consulta
 * @returns {object}
 * @throws {ErroValidacao}
 */
function validarConsultaProdutos(consulta) {
    validarObjetoConsulta(consulta);

    const paginacao = validarPaginacao(consulta);

    let busca;

    if (consulta.busca !== undefined && consulta.busca !== null) {
        if (typeof consulta.busca !== 'string') {
            throw new ErroValidacao(
                'O campo busca deve ser um texto válido.'
            );
        }

        busca = consulta.busca.trim();

        if (busca.length > TAMANHO_MAXIMO_BUSCA) {
            throw new ErroValidacao(
                `O campo busca deve possuir no máximo ${TAMANHO_MAXIMO_BUSCA} caracteres.`
            );
        }

        busca = busca || undefined;
    }

    const categoriaId = validarInteiroPositivo(
        consulta.categoriaId,
        'categoriaId'
    );

    return {
        ...paginacao,
        busca,
        categoriaId,
    };
}

export {
    validarConsultaVendas,
    validarConsultaProdutos,
};

export default {
    validarConsultaVendas,
    validarConsultaProdutos,
};
