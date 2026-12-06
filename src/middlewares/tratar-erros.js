
/**
 *
 * Objetivo:
 * Centralizar o tratamento das exceções geradas durante o processamento
 * das requisições HTTP e padronizar as respostas de erro da API.
 *
 * Responsabilidades:
 * - Identificar erros operacionais da aplicação.
 * - Determinar o código HTTP adequado para cada ocorrência.
 * - Padronizar o formato das respostas de erro.
 * - Disponibilizar detalhes de validação quando aplicável.
 * - Registrar falhas inesperadas para diagnóstico.
 * - Evitar a exposição de informações internas ao cliente.
 *
 * Integrações:
 * - Classes da camada errors.
 * - Middlewares de validação, autenticação e autorização.
 * - Controllers e services dos módulos.
 * - Aplicação Express.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Importa a classe-base para identificar erros controlados.
import ErroAplicacao from '../errors/erro-aplicacao.js';

// Importa a classe de erro de validação para disponibilizar seus detalhes.
import ErroValidacao from '../errors/erro-validacao.js';

// =============================================================================
// CONFIGURAÇÕES
// =============================================================================

// Define a mensagem genérica apresentada em falhas inesperadas.
const MENSAGEM_ERRO_INTERNO = 'Ocorreu um erro interno. Tente novamente mais tarde.';

// Define o código utilizado para falhas não reconhecidas.
const CODIGO_ERRO_INTERNO = 'ERRO_INTERNO';

// =============================================================================
// MIDDLEWARE CENTRALIZADO
// =============================================================================

/**
 * Trata as exceções encaminhadas pelo Express.
 *
 * Erros conhecidos utilizam suas informações padronizadas.
 * Erros inesperados recebem uma resposta genérica para não expor
 * informações internas da aplicação.
 *
 * @param {Error} erro - Exceção recebida.
 * @param {import('express').Request} req - Requisição HTTP.
 * @param {import('express').Response} res - Resposta HTTP.
 * @param {import('express').NextFunction} next - Próximo middleware.
 */
export default function tratarErros(erro, req, res, next) {
    // Evita tentar modificar uma resposta cujos cabeçalhos já foram enviados.
    if (res.headersSent) {
        return next(erro);
    }

    // Identifica se a ocorrência pertence à hierarquia de erros da aplicação.
    const erroConhecido = erro instanceof ErroAplicacao;

    // Define se a ocorrência é operacional e pode apresentar sua mensagem.
    const erroOperacional = erroConhecido && erro.operacional === true;

    // Trata erros de sintaxe produzidos pelo parser JSON do Express.
    const erroJsonInvalido =
        erro instanceof SyntaxError &&
        erro.status === 400 &&
        erro.type === 'entity.parse.failed';

    // Define o código HTTP de acordo com a origem do erro.
    let statusCode = 500;

    if (erroConhecido) {
        statusCode = erro.statusCode;
    } else if (erroJsonInvalido) {
        statusCode = 400;
    } else if (erro?.status === 413) {
        statusCode = 413;
    }

    // Garante que somente códigos HTTP válidos sejam utilizados.
    if (
        !Number.isInteger(statusCode) ||
        statusCode < 400 ||
        statusCode > 599
    ) {
        statusCode = 500;
    }

    // Define o código interno apresentado na resposta.
    const codigo = erroConhecido
        ? erro.codigo
        : erroJsonInvalido
            ? 'JSON_INVALIDO'
            : erro?.status === 413
                ? 'CORPO_REQUISICAO_MUITO_GRANDE'
                : CODIGO_ERRO_INTERNO;

    // Define uma mensagem segura para o cliente.
    const mensagem = erroOperacional
        ? erro.message
        : erroJsonInvalido
            ? 'O corpo da requisição contém um JSON inválido.'
            : erro?.status === 413
                ? 'O corpo da requisição excede o tamanho permitido.'
                : MENSAGEM_ERRO_INTERNO;

    // Registra falhas inesperadas sem expor seus detalhes ao cliente.
    if (!erroOperacional && statusCode >= 500) {
        console.error('[ShopFlow] Erro inesperado:', {
            metodo: req.method,
            caminho: req.path,
            mensagem: erro?.message,
            stack: erro?.stack,
        });
    }

    // Monta a estrutura padronizada da resposta.
    const resposta = {
        erro: {
            codigo,
            mensagem,
        },
    };

    // Inclui os detalhes somente nos erros de validação conhecidos.
    if (erro instanceof ErroValidacao && erro.detalhes.length > 0) {
        resposta.erro.detalhes = erro.detalhes;
    }

    // Retorna a resposta HTTP padronizada.
    return res.status(statusCode).json(resposta);
}
