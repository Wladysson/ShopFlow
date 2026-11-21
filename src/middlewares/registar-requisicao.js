
/**
 * Objetivo:
 * Registrar informações relevantes sobre as requisições HTTP recebidas
 * pela aplicação, permitindo acompanhar o comportamento da API.
 *
 * Responsabilidades:
 * - Registrar o método HTTP e o caminho solicitado.
 * - Registrar o código HTTP da resposta.
 * - Medir o tempo de processamento da requisição.
 * - Registrar a data e o horário de recebimento.
 * - Identificar requisições que resultaram em erros HTTP.
 *
 * Integrações:
 * - Aplicação Express.
 * - Utilitário logger.js, previsto para centralizar os registros.
 * - Middleware centralizado de tratamento de erros.
 *
 * Segurança:
 * - Não registra cabeçalhos de autenticação.
 * - Não registra senhas, tokens ou corpos das requisições.
 * - Não registra parâmetros de consulta, que podem conter informações
 *   pessoais ou dados sensíveis.
 * - Utiliza somente informações necessárias para monitoramento.
 * =============================================================================
 */

// =============================================================================
// CONFIGURAÇÕES
// =============================================================================

// Define os códigos HTTP a partir dos quais a requisição será considerada
// uma resposta de erro para fins de registro.
const STATUS_ERRO = 400;

// =============================================================================
// FUNÇÕES AUXILIARES
// =============================================================================

/**
 * Formata uma duração em milissegundos com precisão de duas casas decimais.
 *
 * @param {number} duracao - Tempo de processamento em milissegundos.
 * @returns {string} Duração formatada.
 */
function formatarDuracao(duracao) {
    // Mantém a precisão adequada para análise dos registros.
    return `${duracao.toFixed(2)} ms`;
}

// =============================================================================
// MIDDLEWARE DE REGISTRO DE REQUISIÇÕES
// =============================================================================

/**
 * Registra informações sobre cada requisição HTTP processada.
 *
 * A duração é calculada utilizando um relógio monotônico,
 * evitando imprecisões causadas por alterações no horário do sistema.
 *
 * @param {import('express').Request} req - Requisição HTTP.
 * @param {import('express').Response} res - Resposta HTTP.
 * @param {import('express').NextFunction} next - Próximo middleware.
 */
export default function registrarRequisicao(req, res, next) {
    // Captura o instante inicial utilizando um relógio de alta precisão.
    const inicio = process.hrtime.bigint();

    // Registra a data e o horário de recebimento da requisição.
    const recebidoEm = new Date().toISOString();

    // Utiliza o evento finish para registrar a resposta efetivamente enviada.
    res.on('finish', () => {
        // Calcula o tempo total de processamento em milissegundos.
        const duracao =
            Number(process.hrtime.bigint() - inicio) / 1_000_000;

        // Organiza as informações relevantes da requisição.
        const registro = {
            data: recebidoEm,
            metodo: req.method,
            caminho: req.path,
            statusCode: res.statusCode,
            duracao: formatarDuracao(duracao),
        };

        // Registra respostas de erro com maior destaque.
        if (res.statusCode >= STATUS_ERRO) {
            console.warn('[ShopFlow] Requisição com erro:', registro);
            return;
        }

        // Registra requisições concluídas normalmente.
        console.info('[ShopFlow] Requisição:', registro);
    });

    // Continua o processamento da requisição.
    return next();
}
