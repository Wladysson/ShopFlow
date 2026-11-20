
/**
 *
 * Objetivo:
 * Representar conflitos que impedem a conclusão de uma operação devido
 * ao estado atual dos dados ou à violação de uma restrição de negócio.
 *
 * Responsabilidades:
 * - Identificar conflitos durante operações da aplicação.
 * - Padronizar o código HTTP 409 (Conflict).
 * - Permitir a identificação interna do erro.
 * - Fornecer mensagens adequadas para o cliente da API.
 *
 * Integrações:
 * - Repositories responsáveis pelas operações no banco de dados.
 * - Services responsáveis pelas regras de negócio.
 * - Módulos de usuários, produtos, categorias, carrinho e pedidos.
 * - Middleware centralizado de tratamento de erros.
 *
 * Exemplos de utilização:
 * - Cadastro de usuário com e-mail já existente.
 * - Cadastro de categoria ou produto com slug duplicado.
 * - Tentativa de compra de produto sem estoque suficiente.
 * - Alteração de pedido incompatível com seu estado atual.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Importa a classe-base utilizada pelos erros da aplicação.
import ErroAplicacao from './erro-aplicacao.js';

// =============================================================================
// CLASSE DE ERRO DE CONFLITO
// =============================================================================

/**
 * Representa um conflito entre uma operação solicitada
 * e o estado atual dos dados ou das regras de negócio.
 *
 * Herda de ErroAplicacao para manter a padronização das exceções
 * e permitir o tratamento centralizado pelo Express.
 */
export default class ErroConflito extends ErroAplicacao {
    /**
     * Cria uma nova ocorrência de erro de conflito.
     *
     * @param {string} mensagem - Descrição do conflito identificado.
     */
    constructor(mensagem = 'Não foi possível concluir a operação devido a um conflito.') {
        // Inicializa o erro com o status HTTP e código padronizados.
        super(mensagem, 409, 'ERRO_CONFLITO');
    }
}
