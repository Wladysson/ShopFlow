
/**
 *
 * Objetivo:
 * Identificar requisições direcionadas a endpoints que não existem
 * ou não foram registrados na aplicação.
 *
 * Responsabilidades:
 * - Capturar requisições sem correspondência com as rotas registradas.
 * - Gerar um erro HTTP 404 padronizado.
 * - Encaminhar a ocorrência ao middleware centralizado.
 *
 * Integrações:
 * - ErroNaoEncontrado.
 * - Middleware tratar-erros.js.
 * - Aplicação Express.
 *
 * Segurança:
 * - Não apresenta informações sobre a estrutura interna das rotas.
 * - Não expõe arquivos, diretórios ou detalhes da implementação.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Importa a classe utilizada para representar recursos não encontrados.
import ErroNaoEncontrado from '../errors/erro-nao-encontrado.js';

// =============================================================================
// MIDDLEWARE DE ROTA NÃO ENCONTRADA
// =============================================================================

/**
 * Trata requisições que não correspondem a nenhuma rota registrada.
 *
 * Deve ser registrado depois de todas as rotas da aplicação
 * e antes do middleware centralizado de tratamento de erros.
 *
 * @param {import('express').Request} req - Requisição HTTP.
 * @param {import('express').Response} res - Resposta HTTP.
 * @param {import('express').NextFunction} next - Próximo middleware.
 */
export default function rotaNaoEncontrada(req, res, next) {
    // Encaminha um erro 404 para o tratamento centralizado.
    return next(
        new ErroNaoEncontrado('O endpoint solicitado não foi encontrado.')
    );
}
