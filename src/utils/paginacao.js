
/*
 * Utilitários para paginação de consultas.
 *
 * Responsabilidades:
 * - Definir valores padrão de paginação.
 * - Validar os parâmetros de página e limite.
 * - Calcular o deslocamento utilizado nas consultas SQL.
 * - Gerar metadados de paginação para respostas da API.
 *
 * Integrações:
 * - Repositórios de produtos, categorias, usuários e pedidos.
 * - Middleware de validação de consultas.
 * - Controladores responsáveis pelas respostas paginadas.
 *
 * Padronização:
 * - A primeira página possui número 1.
 * - O limite padrão é de 10 registros por página.
 * - O limite máximo é de 100 registros por página.
 * - O deslocamento é calculado para utilização com LIMIT e OFFSET.
 */

const PAGINA_PADRAO = 1;
const LIMITE_PADRAO = 10;
const LIMITE_MAXIMO = 100;

/**
 * Converte um parâmetro de paginação para número inteiro positivo.
 *
 * @param {unknown} valor - Valor recebido na consulta.
 * @param {number} valorPadrao - Valor utilizado quando o parâmetro não existe.
 * @param {string} campo - Nome do parâmetro para identificação do erro.
 * @returns {number} Número inteiro validado.
 * @throws {TypeError} Quando o valor não representa um inteiro válido.
 */
function converterParametro(valor, valorPadrao, campo) {
    if (valor === undefined || valor === null || valor === '') {
        return valorPadrao;
    }

    const numero = Number(valor);

    if (!Number.isSafeInteger(numero) || numero < 1) {
        throw new TypeError(
            `O parâmetro "${campo}" deve ser um número inteiro positivo.`,
        );
    }

    return numero;
}

/**
 * Normaliza e valida os parâmetros de paginação.
 *
 * @param {{ pagina?: string | number, limite?: string | number }} parametros
 * @returns {{ pagina: number, limite: number, offset: number }}
 */
export function obterPaginacao(parametros = {}) {
    if (
        typeof parametros !== 'object' ||
        parametros === null ||
        Array.isArray(parametros)
    ) {
        throw new TypeError('Os parâmetros de paginação devem ser um objeto.');
    }

    const pagina = converterParametro(
        parametros.pagina,
        PAGINA_PADRAO,
        'pagina',
    );

    const limiteInformado = converterParametro(
        parametros.limite,
        LIMITE_PADRAO,
        'limite',
    );

    // Impede consultas que tentem recuperar uma quantidade excessiva de dados.
    const limite = Math.min(limiteInformado, LIMITE_MAXIMO);

    // SQLite utiliza OFFSET para determinar a posição inicial dos registros.
    const offset = (pagina - 1) * limite;

    if (!Number.isSafeInteger(offset)) {
        throw new RangeError('O deslocamento da paginação excede o limite seguro.');
    }

    return {
        pagina,
        limite,
        offset,
    };
}

/**
 * Calcula os metadados de uma consulta paginada.
 *
 * @param {number} total - Quantidade total de registros encontrados.
 * @param {number} pagina - Página atual.
 * @param {number} limite - Quantidade de registros por página.
 * @returns {{
 *   pagina: number,
 *   limite: number,
 *   total: number,
 *   totalPaginas: number,
 *   possuiAnterior: boolean,
 *   possuiProxima: boolean
 * }}
 */
export function criarMetadadosPaginacao(total, pagina, limite) {
    if (!Number.isSafeInteger(total) || total < 0) {
        throw new TypeError('O total de registros deve ser um inteiro não negativo.');
    }

    if (
        !Number.isSafeInteger(pagina) ||
        pagina < 1 ||
        !Number.isSafeInteger(limite) ||
        limite < 1 ||
        limite > LIMITE_MAXIMO
    ) {
        throw new TypeError('Os parâmetros de paginação são inválidos.');
    }

    const totalPaginas = Math.ceil(total / limite);

    return {
        pagina,
        limite,
        total,
        totalPaginas,
        possuiAnterior: pagina > 1,
        possuiProxima: pagina < totalPaginas,
    };
}

// Exportação padrão para utilização agrupada.
export default {
    obterPaginacao,
    criarMetadadosPaginacao,
};
