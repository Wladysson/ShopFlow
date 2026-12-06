
/*
 * Utilitários para manipulação e padronização de datas.
 *
 * Responsabilidades:
 * - Obter a data e hora atuais em formato ISO 8601.
 * - Converter datas válidas para o formato ISO 8601.
 * - Validar valores de data.
 * - Formatar datas para exibição no padrão brasileiro.
 *
 * Integrações:
 * - Módulos de usuários, produtos, categorias, endereços e pedidos.
 * - Banco SQLite, que armazena datas em formato textual.
 *
 * Padronização:
 * - Datas persistidas utilizam ISO 8601 em UTC.
 * - A formatação brasileira é destinada à apresentação dos dados.
 * - Valores inválidos não são convertidos silenciosamente.
 */

/**
 * Obtém a data e hora atuais em UTC.
 *
 * @returns {string} Data no formato ISO 8601.
 */
export function obterDataAtual() {
    return new Date().toISOString();
}

/**
 * Verifica se um valor representa uma data válida.
 *
 * @param {unknown} valor - Valor que será validado.
 * @returns {boolean} Indica se o valor representa uma data válida.
 */
export function dataValida(valor) {
    if (
        typeof valor !== 'string' &&
        !(valor instanceof Date)
    ) {
        return false;
    }

    if (valor instanceof Date) {
        return !Number.isNaN(valor.getTime());
    }

    if (valor.trim().length === 0) {
        return false;
    }

    // Impede que valores inválidos sejam normalizados pelo construtor Date.
    const data = new Date(valor);

    return !Number.isNaN(data.getTime());
}

/**
 * Converte uma data válida para ISO 8601 em UTC.
 *
 * @param {string | Date} valor - Data que será convertida.
 * @returns {string} Data convertida para ISO 8601.
 * @throws {TypeError} Quando o valor não representa uma data válida.
 */
export function converterParaISO(valor) {
    if (!dataValida(valor)) {
        throw new TypeError('A data informada é inválida.');
    }

    return new Date(valor).toISOString();
}

/**
 * Formata uma data para o padrão brasileiro.
 *
 * @param {string | Date} valor - Data que será formatada.
 * @param {Intl.DateTimeFormatOptions} opcoes - Opções de formatação.
 * @returns {string} Data formatada no padrão brasileiro.
 * @throws {TypeError} Quando o valor não representa uma data válida.
 */
export function formatarData(
    valor,
    opcoes = {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    },
) {
    if (!dataValida(valor)) {
        throw new TypeError('A data informada é inválida.');
    }

    return new Intl.DateTimeFormat('pt-BR', {
        ...opcoes,
        timeZone: 'America/Fortaleza',
    }).format(new Date(valor));
}

/**
 * Formata uma data com horário no padrão brasileiro.
 *
 * @param {string | Date} valor - Data que será formatada.
 * @returns {string} Data e horário formatados.
 */
export function formatarDataHora(valor) {
    return formatarData(valor, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
}

// Exportação padrão para utilização agrupada.
export default {
    obterDataAtual,
    dataValida,
    converterParaISO,
    formatarData,
    formatarDataHora,
};
