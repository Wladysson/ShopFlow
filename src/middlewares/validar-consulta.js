
/**
 *
 * Objetivo:
 * Validar os parâmetros de consulta enviados na URL antes que
 * sejam utilizados pelos controllers e services da aplicação.
 *
 * Responsabilidades:
 * - Receber uma função de validação específica para a consulta.
 * - Validar os dados armazenados em req.query.
 * - Disponibilizar os dados validados em res.locals.consulta.
 * - Interromper o processamento quando os parâmetros forem inválidos.
 * - Encaminhar os erros para o middleware centralizado.
 *
 * Integrações:
 * - Schemas de validação dos módulos.
 * - ErroValidacao.
 * - Controllers responsáveis por listagens, filtros e pesquisas.
 *
 * Segurança:
 * - Não utiliza diretamente valores de consulta sem validação.
 * - Permite normalizar filtros e parâmetros de paginação.
 * - Não permite que propriedades desconhecidas avancem para os controllers.
 *
 * Observação:
 * No Express 5, req.query é uma propriedade somente de leitura.
 * Por isso, o resultado validado é armazenado em res.locals.consulta.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Importa a classe utilizada para representar erros de validação.
import ErroValidacao from '../errors/erro-validacao.js';

// =============================================================================
// MIDDLEWARE DE VALIDAÇÃO DOS PARÂMETROS DE CONSULTA
// =============================================================================

/**
 * Cria um middleware para validar os parâmetros de consulta da requisição.
 *
 * A função recebida deve retornar um objeto com os parâmetros
 * validados ou lançar um erro quando encontrar dados inválidos.
 *
 * @param {Function} validar - Função responsável pela validação.
 * @returns {import('express').RequestHandler} Middleware de validação.
 */
export default function validarConsulta(validar) {
    // Verifica se foi fornecida uma função de validação.
    if (typeof validar !== 'function') {
        throw new TypeError('O validador da consulta deve ser uma função.');
    }

    // Retorna o middleware utilizado pelas rotas.
    return function verificarConsulta(req, res, next) {
        try {
            // Executa a validação dos parâmetros recebidos na query string.
            const resultado = validar(req.query);

            // Garante que o validador não retorne uma Promise.
            if (
                resultado !== null &&
                typeof resultado === 'object' &&
                typeof resultado.then === 'function'
            ) {
                throw new TypeError(
                    'O validador da consulta deve ser síncrono.'
                );
            }

            // Exige um objeto contendo os parâmetros de consulta validados.
            if (
                resultado === null ||
                typeof resultado !== 'object' ||
                Array.isArray(resultado)
            ) {
                throw new ErroValidacao(
                    'Os parâmetros de consulta são inválidos.'
                );
            }

            // Disponibiliza os dados validados sem modificar req.query.
            res.locals.consulta = resultado;

            // Continua o processamento após a validação.
            return next();
        } catch (erro) {
            // Encaminha o erro para o tratamento centralizado.
            return next(erro);
        }
    };
}
