
/*
 * Utilitários para manipulação de valores monetários.
 *
 * Responsabilidades:
 * - Converter valores em reais para centavos.
 * - Converter centavos para reais.
 * - Validar valores monetários.
 * - Formatar valores no padrão brasileiro.
 *
 * Integrações:
 * - Módulos de produtos, carrinho e pedidos.
 * - Banco SQLite, que armazena valores em centavos.
 * - API REST, que disponibiliza valores decimais em reais.
 *
 * Padronização:
 * - O banco utiliza números inteiros em centavos.
 * - A API utiliza números decimais em reais.
 * - Os cálculos internos devem priorizar valores inteiros.
 */

const FATOR_CENTAVOS = 100;

/**
 * Verifica se um valor representa um número monetário válido.
 *
 * @param {unknown} valor - Valor que será validado.
 * @returns {boolean} Indica se o valor é monetário válido.
 */
export function dinheiroValido(valor) {
    return (
        typeof valor === 'number' &&
        Number.isFinite(valor) &&
        valor >= 0 &&
        Number.isSafeInteger(Math.round(valor * FATOR_CENTAVOS))
    );
}

/**
 * Converte reais para centavos.
 *
 * @param {number} valorEmReais - Valor monetário em reais.
 * @returns {number} Valor convertido para centavos.
 * @throws {TypeError} Quando o valor não é numérico.
 * @throws {RangeError} Quando o valor é inválido ou excede o limite seguro.
 */
export function converterParaCentavos(valorEmReais) {
    if (typeof valorEmReais !== 'number' || !Number.isFinite(valorEmReais)) {
        throw new TypeError('O valor monetário deve ser um número válido.');
    }

    if (!dinheiroValido(valorEmReais)) {
        throw new RangeError('O valor monetário informado é inválido.');
    }

    // O arredondamento evita resíduos de precisão do ponto flutuante.
    return Math.round(valorEmReais * FATOR_CENTAVOS);
}

/**
 * Converte centavos para reais.
 *
 * @param {number} valorEmCentavos - Valor monetário em centavos.
 * @returns {number} Valor convertido para reais.
 * @throws {TypeError} Quando o valor não é inteiro.
 * @throws {RangeError} Quando o valor é negativo ou excede o limite seguro.
 */
export function converterParaReais(valorEmCentavos) {
    if (
        typeof valorEmCentavos !== 'number' ||
        !Number.isSafeInteger(valorEmCentavos)
    ) {
        throw new TypeError('O valor em centavos deve ser um número inteiro seguro.');
    }

    if (valorEmCentavos < 0) {
        throw new RangeError('O valor em centavos não pode ser negativo.');
    }

    return valorEmCentavos / FATOR_CENTAVOS;
}

/**
 * Formata um valor em reais para o padrão monetário brasileiro.
 *
 * @param {number} valorEmReais - Valor monetário em reais.
 * @returns {string} Valor formatado em BRL.
 * @throws {RangeError} Quando o valor monetário é inválido.
 */
export function formatarDinheiro(valorEmReais) {
    if (!dinheiroValido(valorEmReais)) {
        throw new RangeError('O valor monetário informado é inválido.');
    }

    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
    }).format(valorEmReais);
}

// Exportação padrão para utilização agrupada.
export default {
    dinheiroValido,
    converterParaCentavos,
    converterParaReais,
    formatarDinheiro,
};
