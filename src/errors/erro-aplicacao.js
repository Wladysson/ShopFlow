
/**
 *
 * Objetivo:
 * Padronizar os erros operacionais lançados pelas diferentes camadas
 * da aplicação, permitindo identificar falhas esperadas e tratá-las
 * adequadamente no middleware central de erros.
 *
 * Responsabilidades:
 * - Definir uma estrutura comum para os erros da aplicação.
 * - Armazenar uma mensagem compreensível para o cliente.
 * - Associar um código HTTP à ocorrência.
 * - Identificar o código interno do erro.
 * - Diferenciar erros operacionais de falhas inesperadas.
 *
 * Integrações:
 * - Middlewares de tratamento de erros.
 * - Controllers e services dos módulos da aplicação.
 * - Classes especializadas de erros.
 *
 * Segurança:
 * - Não expõe detalhes internos, consultas SQL ou informações sensíveis.
 * - A mensagem deve ser adequada para apresentação ao consumidor da API.
 * - Detalhes técnicos devem permanecer nos registros internos.
 * =============================================================================
 */

// =============================================================================
// CLASSE BASE
// =============================================================================

/**
 * Representa um erro operacional padronizado da aplicação.
 *
 * As classes especializadas devem herdar desta classe para manter
 * a consistência das respostas HTTP e do tratamento centralizado.
 */
export default class ErroAplicacao extends Error {
    /**
     * Cria uma nova ocorrência de erro da aplicação.
     *
     * @param {string} mensagem - Descrição do erro.
     * @param {number} statusCode - Código HTTP associado ao erro.
     * @param {string} codigo - Identificador interno do erro.
     * @param {object} opcoes - Configurações adicionais.
     * @param {boolean} opcoes.operacional - Indica se o erro é esperado.
     */
    constructor(
        mensagem,
        statusCode = 500,
        codigo = 'ERRO_INTERNO',
        { operacional = true } = {}
    ) {
        // Inicializa a classe Error com a mensagem recebida.
        super(mensagem);

        // Define o nome da classe para facilitar a identificação nos logs.
        this.name = this.constructor.name;

        // Registra o código HTTP que será utilizado pelo middleware.
        this.statusCode = statusCode;

        // Mantém o identificador interno para padronizar as respostas da API.
        this.codigo = codigo;

        // Diferencia erros operacionais de falhas inesperadas.
        this.operacional = operacional;

        // Preserva a pilha de execução para facilitar a depuração.
        Error.captureStackTrace?.(this, this.constructor);
    }
}
