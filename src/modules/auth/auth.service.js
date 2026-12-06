
/*
 * Responsabilidades:
 * - Implementar as regras de negócio do cadastro de usuários.
 * - Verificar as credenciais durante o login.
 * - Gerar tokens JWT para usuários autenticados.
 * - Consultar os dados públicos do usuário.
 * - Impedir a autenticação de contas inexistentes ou desativadas.
 *
 * Integrações:
 * - auth.repository.js: realiza operações de persistência dos usuários.
 * - utils/senhas.js: gera e compara hashes de senhas.
 * - utils/tokens.js: disponibiliza operações de gerenciamento JWT.
 * - errors/erro-autenticacao.js: representa falhas de autenticação.
 * - errors/erro-conflito.js: representa conflitos de cadastro.
 *
 * Segurança:
 * - Senhas são armazenadas exclusivamente como hashes bcrypt.
 * - O papel CUSTOMER é atribuído pelo servidor durante o cadastro.
 * - Falhas de login utilizam uma mensagem genérica para não revelar
 *   se determinado endereço de e-mail está cadastrado.
 * - Hashes de senha nunca são incluídos nos dados públicos.
 */

import authRepository from './auth.repository.js';

import { hashSenha, compararSenha } from '../../utils/senhas.js';
import { gerarToken } from '../../utils/tokens.js';

import ErroAutenticacao from '../../errors/erro-autenticacao.js';
import ErroConflito from '../../errors/erro-conflito.js';
import ErroNaoEncontrado from '../../errors/erro-nao-encontrado.js';

// Papel padrão atribuído aos usuários cadastrados pela aplicação.
const PAPEL_PADRAO = 'CUSTOMER';

// Mensagem única para falhas de autenticação.
const MENSAGEM_CREDENCIAIS_INVALIDAS = 'E-mail ou senha inválidos.';

/**
 * Normaliza os dados públicos de um usuário.
 *
 * @param {object} usuario - Registro retornado pelo repositório.
 * @returns {{ id: number, nome: string, email: string, papel: string }}
 */
function obterDadosPublicos(usuario) {
    return {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        papel: usuario.papel,
    };
}

/**
 * Verifica se uma conta está ativa.
 *
 * O SQLite representa valores booleanos como 0 e 1.
 *
 * @param {object} usuario - Registro retornado pelo repositório.
 * @returns {boolean} Indica se a conta está ativa.
 */
function usuarioAtivo(usuario) {
    return usuario.ativo === 1 || usuario.ativo === true;
}

/**
 * Cadastra um novo usuário na aplicação.
 *
 * @param {{ nome: string, email: string, senha: string }} dados
 * @returns {Promise<object>} Dados públicos do usuário cadastrado.
 * @throws {ErroConflito} Quando o e-mail já está cadastrado.
 */
async function registrar({ nome, email, senha }) {
    // Normaliza o endereço para evitar cadastros com espaços ou
    // diferenças de letras maiúsculas e minúsculas.
    const emailNormalizado = email.trim().toLowerCase();

    // Verifica previamente se o endereço já está cadastrado.
    const usuarioExistente = await authRepository.buscarPorEmail(
        emailNormalizado,
    );

    if (usuarioExistente) {
        throw new ErroConflito('O endereço de e-mail já está cadastrado.');
    }

    // Gera o hash antes de persistir os dados do usuário.
    const senhaHash = await hashSenha(senha);

    // O papel é definido exclusivamente pelo backend.
    // Nunca utilizar um papel recebido diretamente do cliente.
    const usuarioCriado = await authRepository.criar({
        nome: nome.trim(),
        email: emailNormalizado,
        senha_hash: senhaHash,
        papel: PAPEL_PADRAO,
    });

    return obterDadosPublicos(usuarioCriado);
}

/**
 * Autentica um usuário utilizando e-mail e senha.
 *
 * @param {{ email: string, senha: string }} dados
 * @returns {Promise<{ token: string, usuario: object }>}
 * @throws {ErroAutenticacao} Quando as credenciais são inválidas.
 */
async function login({ email, senha }) {
    const emailNormalizado = email.trim().toLowerCase();

    // Busca o usuário pelo endereço normalizado.
    const usuario = await authRepository.buscarPorEmail(emailNormalizado);

    // Utiliza a mesma mensagem para usuário inexistente e senha incorreta.
    if (!usuario || !usuarioAtivo(usuario)) {
        throw new ErroAutenticacao(MENSAGEM_CREDENCIAIS_INVALIDAS);
    }

    // Compara a senha informada com o hash armazenado no banco.
    const senhaValida = await compararSenha(senha, usuario.senha_hash);

    if (!senhaValida) {
        throw new ErroAutenticacao(MENSAGEM_CREDENCIAIS_INVALIDAS);
    }

    // Gera um JWT contendo o identificador e o papel do usuário.
    const token = gerarToken({
        id: usuario.id,
        papel: usuario.papel,
    });

    return {
        token,
        usuario: obterDadosPublicos(usuario),
    };
}

/**
 * Obtém os dados públicos de um usuário pelo identificador.
 *
 * @param {number | string} id - Identificador do usuário.
 * @returns {Promise<object>} Dados públicos do usuário.
 * @throws {ErroNaoEncontrado} Quando o usuário não existe.
 * @throws {ErroAutenticacao} Quando a conta está desativada.
 */
async function obterUsuario(id) {
    const usuario = await authRepository.buscarPorId(id);

    if (!usuario) {
        throw new ErroNaoEncontrado('Usuário não encontrado.');
    }

    // Impede que contas desativadas continuem sendo consideradas válidas
    // durante a consulta dos dados da sessão.
    if (!usuarioAtivo(usuario)) {
        throw new ErroAutenticacao('A conta associada à sessão está desativada.');
    }

    return obterDadosPublicos(usuario);
}

// Exporta os métodos utilizados pelo controlador de autenticação.
export default {
    registrar,
    login,
    obterUsuario,
};
