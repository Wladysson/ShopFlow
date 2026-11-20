
/**
 *
 * Objetivo:
 * Validar os parâmetros dinâmicos presentes nas URLs das requisições
 * antes de encaminhá-las aos controllers.
 *
 * Responsabilidades:
 * - Receber uma função de validação específica para a rota.
 * - Validar os dados armazenados em req.params.
 * - Substituir os parâmetros originais pelos dados validados.
 * - Interromper o processamento quando os parâmetros forem inválidos.
 * - Encaminhar os erros para o middleware centralizado.
 *
 * Integrações:
 * - Schemas de validação dos módulos.
 * - ErroValidacao.
 * - Rotas e controllers da aplicação.
 *
 * Segurança:
 * - Não confia nos valores enviados diretamente pela URL.
 * - Permite validar identificadores antes de operações no banco.
 * - Evita que parâmetros inválidos avancem para as regras de negócio.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Importa a classe utilizada para representar erros de validação.
import ErroValidacao from '../errors/erro-validacao.js';

// =============================================================================
// MIDDLEWARE DE VALIDAÇÃO DOS PARÂMETROS
// =============================================================================

/**
 * Cria um middleware para validar os parâmetros dinâmicos de uma rota.
 *
 * A função recebida deve retornar um objeto com os parâmetros
 * validados ou lançar um erro quando encontrar dados inválidos.
 *
 * @param {Function} validar - Função responsável pela validação.
 * @returns {import('express').RequestHandler} Middleware de validação.
 */
export default function validarParametros(validar) {
    // Verifica se foi fornecida uma função de validação.
    if (typeof validar !== 'function') {
        throw new TypeError('O validador dos parâmetros deve ser uma função.');
    }

    // Retorna o middleware utilizado pelas rotas.
    return function verificarParametros(req, res, next) {
        try {
            // Executa a validação dos parâmetros recebidos pela rota.
            const resultado = validar(req.params);

            // Garante que o validador não retorne uma Promise.
            if (
                resultado !== null &&
                typeof resultado === 'object' &&
                typeof resultado.then === 'function'
            ) {
                throw new TypeError(
                    'O validador dos parâmetros deve ser síncrono.'
                );
            }

            // Exige um objeto contendo os parâmetros validados.
            if (
                resultado === null ||
                typeof resultado !== 'object' ||
                Array.isArray(resultado)
            ) {
                throw new ErroValidacao(
                    'Os parâmetros da rota são inválidos.'
                );
            }

            // Substitui os parâmetros originais pelos dados validados.
            req.params = resultado;

            // Continua o processamento após a validação.
            return next();
        } catch (erro) {
            // Encaminha o erro para o tratamento centralizado.
            return next(erro);
        }
    };
}
