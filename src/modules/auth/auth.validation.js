
/*
 *
 * Responsabilidades:
 * - Validar os dados recebidos durante o cadastro.
 * - Validar as credenciais recebidas durante o login.
 * - Normalizar nome e endereço de e-mail.
 * - Impedir dados incompatíveis com o esquema do banco.
 *
 * Integrações:
 * - middlewares/validar-corpo.js: executa as funções de validação.
 * - auth.routes.js: utiliza validarCadastro e validarLogin.
 * - errors/erro-validacao.js: representa falhas de validação.
 *
 * Segurança:
 * - Senhas nunca são modificadas por normalização ou trim.
 * - O tamanho máximo da senha considera bytes UTF-8,
 *   respeitando o limite de 72 bytes do bcrypt.
 * - Campos não previstos são descartados.
 * - O papel do usuário não é aceito como entrada do cadastro.
 */

import ErroValidacao from '../../errors/erro-validacao.js';

// Limites compatíveis com o esquema da tabela usuarios.
const TAMANHO_MINIMO_NOME = 2;
const TAMANHO_MAXIMO_NOME = 120;
const TAMANHO_MAXIMO_EMAIL = 254;
const TAMANHO_MINIMO_SENHA = 8;
const TAMANHO_MAXIMO_SENHA_BYTES = 72;

// Expressão básica para verificar a estrutura do endereço de e-mail.
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Verifica se os dados recebidos formam um objeto válido.
 *
 * @param {unknown} dados - Dados recebidos pela requisição.
 * @throws {ErroValidacao} Quando os dados não são um objeto válido.
 */
function validarObjeto(dados) {
    if (
        typeof dados !== 'object' ||
        dados === null ||
        Array.isArray(dados)
    ) {
        throw new ErroValidacao(
            'O corpo da requisição deve conter um objeto válido.',
        );
    }
}

/**
 * Valida e normaliza um endereço de e-mail.
 *
 * @param {unknown} email - Endereço recebido.
 * @param {Array<object>} detalhes - Lista de problemas encontrados.
 * @returns {string | undefined} E-mail normalizado.
 */
function validarEmail(email, detalhes) {
    if (typeof email !== 'string') {
        detalhes.push({
            campo: 'email',
            mensagem: 'O e-mail deve ser informado como texto.',
        });

        return undefined;
    }

    const emailNormalizado = email.trim().toLowerCase();

    if (emailNormalizado.length === 0) {
        detalhes.push({
            campo: 'email',
            mensagem: 'O e-mail é obrigatório.',
        });

        return undefined;
    }

    if (emailNormalizado.length > TAMANHO_MAXIMO_EMAIL) {
        detalhes.push({
            campo: 'email',
            mensagem: `O e-mail deve possuir no máximo ${TAMANHO_MAXIMO_EMAIL} caracteres.`,
        });

        return undefined;
    }

    if (!REGEX_EMAIL.test(emailNormalizado)) {
        detalhes.push({
            campo: 'email',
            mensagem: 'Informe um endereço de e-mail válido.',
        });

        return undefined;
    }

    return emailNormalizado;
}

/**
 * Valida uma senha sem modificar seu conteúdo.
 *
 * @param {unknown} senha - Senha recebida.
 * @param {Array<object>} detalhes - Lista de problemas encontrados.
 * @param {boolean} validarTamanhoMinimo - Indica se o mínimo será aplicado.
 * @returns {string | undefined} Senha original quando válida.
 */
function validarSenha(senha, detalhes, validarTamanhoMinimo = true) {
    if (typeof senha !== 'string') {
        detalhes.push({
            campo: 'senha',
            mensagem: 'A senha deve ser informada como texto.',
        });

        return undefined;
    }

    if (senha.length === 0) {
        detalhes.push({
            campo: 'senha',
            mensagem: 'A senha é obrigatória.',
        });

        return undefined;
    }

    if (
        validarTamanhoMinimo &&
        senha.length < TAMANHO_MINIMO_SENHA
    ) {
        detalhes.push({
            campo: 'senha',
            mensagem: `A senha deve possuir pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`,
        });

        return undefined;
    }

    // O bcrypt processa no máximo 72 bytes, considerando UTF-8.
    const tamanhoEmBytes = Buffer.byteLength(senha, 'utf8');

    if (tamanhoEmBytes > TAMANHO_MAXIMO_SENHA_BYTES) {
        detalhes.push({
            campo: 'senha',
            mensagem: `A senha não pode ultrapassar ${TAMANHO_MAXIMO_SENHA_BYTES} bytes em UTF-8.`,
        });

        return undefined;
    }

    return senha;
}

/**
 * Valida os dados necessários para cadastrar um usuário.
 *
 * @param {object} dados - Dados recebidos no cadastro.
 * @returns {{ nome: string, email: string, senha: string }}
 * @throws {ErroValidacao} Quando algum campo é inválido.
 */
export function validarCadastro(dados) {
    validarObjeto(dados);

    const detalhes = [];

    let nome;

    if (typeof dados.nome !== 'string') {
        detalhes.push({
            campo: 'nome',
            mensagem: 'O nome deve ser informado como texto.',
        });
    } else {
        nome = dados.nome.trim();

        if (nome.length < TAMANHO_MINIMO_NOME) {
            detalhes.push({
                campo: 'nome',
                mensagem: `O nome deve possuir pelo menos ${TAMANHO_MINIMO_NOME} caracteres.`,
            });
        }

        if (nome.length > TAMANHO_MAXIMO_NOME) {
            detalhes.push({
                campo: 'nome',
                mensagem: `O nome deve possuir no máximo ${TAMANHO_MAXIMO_NOME} caracteres.`,
            });
        }
    }

    const email = validarEmail(dados.email, detalhes);
    const senha = validarSenha(dados.senha, detalhes);

    if (detalhes.length > 0) {
        throw new ErroValidacao(
            'Os dados informados para cadastro são inválidos.',
            detalhes,
        );
    }

    // Retorna somente os campos permitidos para o cadastro.
    return {
        nome,
        email,
        senha,
    };
}

/**
 * Valida as credenciais necessárias para realizar login.
 *
 * @param {object} dados - Credenciais recebidas.
 * @returns {{ email: string, senha: string }}
 * @throws {ErroValidacao} Quando algum campo é inválido.
 */
export function validarLogin(dados) {
    validarObjeto(dados);

    const detalhes = [];

    const email = validarEmail(dados.email, detalhes);

    // No login, não é necessário reaplicar o tamanho mínimo.
    // A senha precisa apenas respeitar o limite de processamento.
    const senha = validarSenha(dados.senha, detalhes, false);

    if (detalhes.length > 0) {
        throw new ErroValidacao(
            'As credenciais informadas são inválidas.',
            detalhes,
        );
    }

    return {
        email,
        senha,
    };
}

// Exportação padrão para utilização agrupada.
export default {
    validarCadastro,
    validarLogin,
};
