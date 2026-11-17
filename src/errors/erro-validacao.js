
/**
 *
 * Objetivo:
 * Representar erros causados por dados inválidos enviados pelo cliente
 * durante operações realizadas na API.
 *
 * Responsabilidades:
 * - Identificar falhas de validação de dados.
 * - Padronizar o código HTTP 400 (Bad Request).
 * - Permitir a identificação interna do erro.
 * - Armazenar detalhes adicionais sobre os campos inválidos.
 *
 * Integrações:
 * - Middlewares de validação de corpo, parâmetros e consultas.
 * - Schemas de validação dos módulos.
 * - Services responsáveis pelas regras de negócio.
 * - Middleware centralizado de tratamento de erros.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Importa a classe-base utilizada por todos os erros da aplicação.
import ErroAplicacao from './erro-aplicacao.js';

// =============================================================================
// CLASSE DE ERRO DE VALIDAÇÃO
// =============================================================================

/**
 * Representa uma falha de validação nos dados recebidos pela API.
 *
 * Herda de ErroAplicacao para manter o padrão de tratamento
 * utilizado pelo restante da aplicação.
 */
export default class ErroValidacao extends ErroAplicacao {
    /**
     * Cria uma nova ocorrência de erro de validação.
     *
     * @param {string} mensagem - Descrição da falha de validação.
     * @param {Array<object>} detalhes - Informações sobre os campos inválidos.
     */
    constructor(mensagem = 'Os dados informados são inválidos.', detalhes = []) {
        // Inicializa o erro com o status HTTP e código padronizados.
        super(mensagem, 400, 'ERRO_VALIDACAO');

        // Armazena os detalhes necessários para identificar os problemas.
        // Garante que o atributo sempre seja um array.
        this.detalhes = Array.isArray(detalhes) ? detalhes : [];
    }
}
