/**
 *
 * Objetivo:
 * Representar solicitações referentes a recursos que não foram encontrados
 * durante o processamento de uma operação da API.
 *
 * Responsabilidades:
 * - Identificar recursos inexistentes ou indisponíveis.
 * - Padronizar o código HTTP 404 (Not Found).
 * - Permitir a identificação interna do erro.
 * - Fornecer mensagens adequadas para o cliente da API.
 *
 * Integrações:
 * - Repositories responsáveis pelas consultas ao banco de dados.
 * - Services dos módulos da aplicação.
 * - Controllers que verificam a existência de recursos.
 * - Middleware centralizado de tratamento de erros.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Importa a classe-base utilizada pelos erros da aplicação.
import ErroAplicacao from './erro-aplicacao.js';

// =============================================================================
// CLASSE DE ERRO DE RECURSO NÃO ENCONTRADO
// =============================================================================

/**
 * Representa uma solicitação para um recurso inexistente.
 *
 * Pode ser utilizada em operações envolvendo produtos, categorias,
 * usuários, endereços, carrinhos e pedidos.
 */
export default class ErroNaoEncontrado extends ErroAplicacao {
    /**
     * Cria uma nova ocorrência de recurso não encontrado.
     *
     * @param {string} mensagem - Descrição do recurso não localizado.
     */
    constructor(mensagem = 'O recurso solicitado não foi encontrado.') {
        // Inicializa o erro com o status HTTP e código padronizados.
        super(mensagem, 404, 'ERRO_NAO_ENCONTRADO');
    }
}
