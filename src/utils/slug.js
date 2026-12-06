
/*
 * Utilitários para geração e normalização de slugs.
 *
 * Responsabilidades:
 * - Converter textos em identificadores amigáveis para URLs.
 * - Remover acentos e caracteres especiais.
 * - Normalizar espaços e separadores.
 * - Padronizar slugs em letras minúsculas.
 *
 * Integrações:
 * - Módulos de categorias e produtos.
 * - Repositórios que armazenam slugs no banco SQLite.
 *
 * Padronização:
 * - Os slugs utilizam letras minúsculas.
 * - Palavras são separadas por hífens.
 * - Caracteres acentuados são convertidos para seus equivalentes.
 * - Caracteres especiais e separadores repetidos são removidos.
 */

/**
 * Converte um texto em slug.
 *
 * @param {string} texto - Texto que será convertido.
 * @returns {string} Slug normalizado.
 * @throws {TypeError} Quando o valor informado não é uma string.
 */
export function gerarSlug(texto) {
    if (typeof texto !== 'string') {
        throw new TypeError('O texto utilizado para gerar o slug deve ser uma string.');
    }

    // Normaliza caracteres Unicode e remove marcas de acentuação.
    const slug = texto
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        // Substitui sequências de caracteres não alfanuméricos por hífens.
        .replace(/[^a-z0-9]+/g, '-')
        // Remove hífens existentes nas extremidades.
        .replace(/^-+|-+$/g, '');

    return slug;
}

/**
 * Verifica se um valor segue o padrão de slug adotado.
 *
 * @param {unknown} valor - Valor que será validado.
 * @returns {boolean} Indica se o valor é um slug válido.
 */
export function slugValido(valor) {
    if (typeof valor !== 'string') {
        return false;
    }

    // Aceita somente letras minúsculas, números e hífens entre palavras.
    return (
        valor.length >= 2 &&
        valor.length <= 180 &&
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(valor)
    );
}

// Exportação padrão para utilização agrupada.
export default {
    gerarSlug,
    slugValido,
};
