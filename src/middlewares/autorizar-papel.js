
/**
 *
 * Objetivo:
 * Controlar o acesso aos recursos da API com base no papel do usuário
 * autenticado, aplicando as regras de autorização do sistema.
 *
 * Responsabilidades:
 * - Receber os papéis autorizados para determinada rota.
 * - Verificar se existe um usuário autenticado na requisição.
 * - Comparar o papel do usuário com os papéis permitidos.
 * - Impedir operações realizadas por usuários sem autorização.
 *
 * Integrações:
 * - Middleware autenticar.js.
 * - ErroAutenticacao para requisições sem usuário autenticado.
 * - ErroAutorizacao para usuários sem permissão.
 * - Rotas dos módulos administrativos e comerciais.
 *
 * Segurança:
 * - Considera exclusivamente o papel definido pelo middleware
 *   de autenticação após a validação do JWT.
 * - Não confia em papéis enviados pelo cliente.
 * - Restringe a autorização aos papéis definidos pela aplicação.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Importa o erro utilizado quando não existe autenticação válida.
import ErroAutenticacao from '../errors/erro-autenticacao.js';

// Importa o erro utilizado quando o usuário não possui permissão.
import ErroAutorizacao from '../errors/erro-autorizacao.js';

// =============================================================================
// CONFIGURAÇÃO DE PAPÉIS
// =============================================================================

// Define os únicos papéis reconhecidos pelo sistema.
const PAPEIS_VALIDOS = Object.freeze(['CUSTOMER', 'ADMIN']);

// =============================================================================
// MIDDLEWARE DE AUTORIZAÇÃO
// =============================================================================

/**
 * Cria um middleware que permite o acesso somente aos papéis informados.
 *
 * A função deve ser utilizada depois do middleware autenticar.js,
 * responsável por preencher req.usuario.
 *
 * @param {...string} papeisPermitidos - Papéis autorizados na rota.
 * @returns {import('express').RequestHandler} Middleware de autorização.
 */
export default function autorizarPapel(...papeisPermitidos) {
    // Impede a criação de um middleware sem papéis autorizados.
    if (papeisPermitidos.length === 0) {
        throw new TypeError('Informe pelo menos um papel autorizado.');
    }

    // Verifica se todos os papéis informados pertencem ao sistema.
    const papeisInvalidos = papeisPermitidos.filter(
        (papel) => !PAPEIS_VALIDOS.includes(papel)
    );

    // Impede configurações incorretas nas definições das rotas.
    if (papeisInvalidos.length > 0) {
        throw new TypeError(
            `Papéis de autorização inválidos: ${papeisInvalidos.join(', ')}.`
        );
    }

    // Retorna o middleware que será executado durante a requisição.
    return function verificarAutorizacao(req, res, next) {
        // Garante que a rota esteja protegida pela autenticação.
        if (!req.usuario) {
            return next(
                new ErroAutenticacao('É necessário realizar a autenticação para continuar.')
            );
        }

        // Obtém o papel definido pelo middleware de autenticação.
        const papelUsuario = req.usuario.papel;

        // Verifica se o papel do usuário está entre os permitidos.
        if (!papeisPermitidos.includes(papelUsuario)) {
            return next(
                new ErroAutorizacao('Você não possui permissão para acessar este recurso.')
            );
        }

        // Permite o acesso quando o usuário possui autorização.
        return next();
    };
}
