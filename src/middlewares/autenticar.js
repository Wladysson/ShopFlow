
/**
 *
 * Objetivo:
 * Verificar a autenticidade dos tokens JWT enviados pelos clientes
 * e identificar o usuário responsável pela requisição.
 *
 * Responsabilidades:
 * - Extrair o token JWT do cabeçalho Authorization.
 * - Validar a assinatura, a expiração e os dados do token.
 * - Identificar o usuário por meio do identificador armazenado no token.
 * - Disponibilizar os dados autenticados em req.usuario.
 * - Impedir o acesso a recursos protegidos quando a autenticação falhar.
 *
 * Integrações:
 * - Configuração JWT em config/jwt.js.
 * - ErroAutenticacao para falhas de autenticação.
 * - Middlewares de autorização.
 * - Controllers e services dos módulos protegidos.
 *
 * Segurança:
 * - Aceita exclusivamente o esquema Bearer.
 * - Não confia em identificadores de usuário enviados pelo cliente.
 * - Não disponibiliza o token original aos controllers.
 * - Não expõe detalhes internos da validação criptográfica.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Importa a função responsável pela validação dos tokens JWT.
import { verificarToken } from '../config/jwt.js';

// Importa o erro utilizado quando a autenticação não é válida.
import ErroAutenticacao from '../errors/erro-autenticacao.js';

// =============================================================================
// MIDDLEWARE DE AUTENTICAÇÃO
// =============================================================================

/**
 * Verifica o token JWT e identifica o usuário autenticado.
 *
 * O identificador e o papel são extraídos exclusivamente do token
 * validado, evitando confiar em informações enviadas pelo cliente.
 *
 * @param {import('express').Request} req - Requisição HTTP.
 * @param {import('express').Response} res - Resposta HTTP.
 * @param {import('express').NextFunction} next - Próximo middleware.
 */
export default function autenticar(req, res, next) {
    try {
        // Obtém o cabeçalho de autorização da requisição.
        const cabecalhoAutorizacao = req.get('Authorization');

        // Impede o acesso quando o cabeçalho não foi informado.
        if (!cabecalhoAutorizacao) {
            throw new ErroAutenticacao('É necessário realizar a autenticação para continuar.');
        }

        // Aceita somente tokens enviados no formato Bearer.
        const correspondencia = cabecalhoAutorizacao.match(/^Bearer\s+(\S+)$/i);

        // Rejeita cabeçalhos vazios ou com esquema de autenticação inválido.
        if (!correspondencia) {
            throw new ErroAutenticacao('O formato do token de autenticação é inválido.');
        }

        // Extrai o token sem aceitar valores adicionais no cabeçalho.
        const token = correspondencia[1];

        // Verifica a assinatura, a validade e as informações do token.
        const payload = verificarToken(token);

        // Disponibiliza somente os dados necessários para os próximos
        // middlewares e controllers.
        req.usuario = Object.freeze({
            id: payload.sub,
            papel: payload.role,
        });

        // Encaminha a requisição após a autenticação bem-sucedida.
        return next();
    } catch (erro) {
        // Preserva erros de autenticação já padronizados.
        if (erro instanceof ErroAutenticacao) {
            return next(erro);
        }

        // Não expõe detalhes criptográficos ou internos do JWT.
        return next(
            new ErroAutenticacao('O token de autenticação é inválido ou expirou.')
        );
    }
}
