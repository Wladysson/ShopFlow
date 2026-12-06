
/**
 *
 * Objetivo:
 * Representar falhas que impedem a identificação ou autenticação
 * de um usuário durante o acesso aos recursos protegidos da API.
 *
 * Responsabilidades:
 * - Identificar falhas de autenticação.
 * - Padronizar o código HTTP 401 (Unauthorized).
 * - Permitir a identificação interna do erro.
 * - Fornecer mensagens adequadas para o cliente da API.
 *
 * Integrações:
 * - Módulo de autenticação.
 * - Middleware de autenticação JWT.
 * - Services responsáveis pelo login e validação de credenciais.
 * - Middleware centralizado de tratamento de erros.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Importa a classe-base utilizada por todos os erros da aplicação.
import ErroAplicacao from './erro-aplicacao.js';

// =============================================================================
// CLASSE DE ERRO DE AUTENTICAÇÃO
// =============================================================================

/**
 * Representa uma falha durante o processo de autenticação.
 *
 * Herda de ErroAplicacao para manter a padronização dos erros HTTP
 * e permitir o tratamento centralizado das exceções.
 */
export default class ErroAutenticacao extends ErroAplicacao {
    /**
     * Cria uma nova ocorrência de erro de autenticação.
     *
     * @param {string} mensagem - Descrição da falha de autenticação.
     */
    constructor(mensagem = 'Não foi possível autenticar o usuário.') {
        // Inicializa o erro com o status HTTP e código padronizados.
        super(mensagem, 401, 'ERRO_AUTENTICACAO');
    }
}
