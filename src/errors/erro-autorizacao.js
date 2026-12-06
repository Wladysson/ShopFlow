
/**
 *
 * Objetivo:
 * Representar falhas de autorização ocorridas quando um usuário autenticado
 * tenta acessar recursos ou executar operações sem possuir as permissões
 * necessárias.
 *
 * Responsabilidades:
 * - Identificar acessos não autorizados por falta de permissão.
 * - Padronizar o código HTTP 403 (Forbidden).
 * - Permitir a identificação interna do erro.
 * - Fornecer mensagens adequadas para o cliente da API.
 *
 * Integrações:
 * - Middleware de autorização por papel.
 * - Módulos administrativos.
 * - Services que aplicam regras de acesso.
 * - Middleware centralizado de tratamento de erros.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Importa a classe-base utilizada pelos erros da aplicação.
import ErroAplicacao from './erro-aplicacao.js';

// =============================================================================
// CLASSE DE ERRO DE AUTORIZAÇÃO
// =============================================================================

/**
 * Representa uma tentativa de acesso sem permissão suficiente.
 *
 * É utilizada quando a identidade do usuário já foi reconhecida,
 * mas suas permissões não permitem realizar a operação solicitada.
 */
export default class ErroAutorizacao extends ErroAplicacao {
    /**
     * Cria uma nova ocorrência de erro de autorização.
     *
     * @param {string} mensagem - Descrição da restrição de acesso.
     */
    constructor(mensagem = 'Você não possui permissão para realizar esta operação.') {
        // Inicializa o erro com o status HTTP e código padronizados.
        super(mensagem, 403, 'ERRO_AUTORIZACAO');
    }
}
