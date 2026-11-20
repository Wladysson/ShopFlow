
/**
 * Objetivo:
 * Validar os dados enviados no corpo das requisições HTTP antes que
 * sejam processados pelos controllers e services da aplicação.
 *
 * Responsabilidades:
 * - Receber uma função de validação específica para a operação.
 * - Validar os dados armazenados em req.body.
 * - Substituir req.body pelos dados validados e normalizados.
 * - Interromper o processamento quando os dados forem inválidos.
 * - Encaminhar os erros para o middleware centralizado.
 *
 * Integrações:
 * - Schemas de validação dos módulos.
 * - ErroValidacao.
 * - Controllers e services da aplicação.
 *
 * Segurança:
 * - Não permite que dados não validados avancem para os controllers.
 * - Permite que os schemas removam propriedades não reconhecidas.
 * - Não registra nem expõe valores sensíveis presentes no corpo.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Importa a classe utilizada para representar erros de validação.
import ErroValidacao from '../errors/erro-validacao.js';

// =============================================================================
// MIDDLEWARE DE VALIDAÇÃO DO CORPO
// =============================================================================

/**
 * Cria um middleware para validar o corpo de uma requisição HTTP.
 *
 * A função recebida deve retornar os dados validados ou lançar
 * um erro quando encontrar informações inválidas.
 *
 * @param {Function} validar - Função responsável pela validação.
 * @returns {import('express').RequestHandler} Middleware de validação.
 */
export default function validarCorpo(validar) {
    // Verifica se foi fornecida uma função de validação.
    if (typeof validar !== 'function') {
        throw new TypeError('O validador do corpo deve ser uma função.');
    }

    // Retorna o middleware utilizado pelas rotas.
    return function verificarCorpo(req, res, next) {
        try {
            // Executa a validação utilizando os dados recebidos.
            const resultado = validar(req.body);

            // Impede que validadores retornem resultados assíncronos
            // sem que o middleware tenha sido projetado para aguardá-los.
            if (
                resultado !== null &&
                typeof resultado === 'object' &&
                typeof resultado.then === 'function'
            ) {
                throw new TypeError(
                    'O validador do corpo deve ser síncrono.'
                );
            }

            // Substitui o corpo original pelos dados validados.
            // Caso o validador não retorne um objeto, a requisição é rejeitada.
            if (
                resultado === null ||
                typeof resultado !== 'object' ||
                Array.isArray(resultado)
            ) {
                throw new ErroValidacao(
                    'O corpo da requisição deve conter dados válidos.'
                );
            }

            req.body = resultado;

            // Continua o processamento após a validação.
            return next();
        } catch (erro) {
            // Encaminha erros de validação sem alterar seus detalhes.
            if (erro instanceof ErroValidacao) {
                return next(erro);
            }

            // Encaminha erros inesperados para o tratamento centralizado.
            return next(erro);
        }
    };
}
