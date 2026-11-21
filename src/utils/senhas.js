
/*
 * Utilitários de segurança para senhas dos usuários.
 *
 * Responsabilidades:
 * - Gerar hashes utilizando o algoritmo bcrypt.
 * - Comparar senhas informadas com hashes armazenados.
 * - Aplicar a quantidade de rodadas configurada no ambiente.
 *
 * Integrações:
 * - bcrypt: biblioteca responsável pelo processamento criptográfico.
 * - config/ambiente.js: fornece a configuração BCRYPT_SALT_ROUNDS.
 *
 * Segurança:
 * - As senhas nunca devem ser armazenadas em texto puro.
 * - A comparação utiliza bcrypt.compare, evitando comparações manuais.
 * - Senhas com mais de 72 bytes são rejeitadas para evitar truncamento
 *   silencioso pelo bcrypt.
 */

import bcrypt from 'bcrypt';

import { BCRYPT_SALT_ROUNDS } from '../config/ambiente.js';

// O bcrypt considera no máximo 72 bytes da senha durante o processamento.
const LIMITE_BYTES_SENHA = 72;

/**
 * Valida o formato e o tamanho da senha antes do processamento.
 *
 * @param {string} senha - Senha recebida para processamento.
 * @throws {TypeError} Quando a senha não é uma string válida.
 * @throws {RangeError} Quando a senha ultrapassa o limite do bcrypt.
 */
function validarSenha(senha) {
    if (typeof senha !== 'string' || senha.length === 0) {
        throw new TypeError('A senha deve ser uma string não vazia.');
    }

    // O limite considera bytes UTF-8, não a quantidade de caracteres.
    const tamanhoEmBytes = Buffer.byteLength(senha, 'utf8');

    if (tamanhoEmBytes > LIMITE_BYTES_SENHA) {
        throw new RangeError(
            'A senha não pode ultrapassar 72 bytes em UTF-8.',
        );
    }
}

/**
 * Gera um hash bcrypt para uma senha.
 *
 * @param {string} senha - Senha original do usuário.
 * @returns {Promise<string>} Hash bcrypt gerado.
 */
export async function hashSenha(senha) {
    validarSenha(senha);

    // O bcrypt gera automaticamente um salt aleatório para cada hash.
    return bcrypt.hash(senha, BCRYPT_SALT_ROUNDS);
}

/**
 * Compara uma senha informada com um hash armazenado.
 *
 * @param {string} senha - Senha informada durante a autenticação.
 * @param {string} hashArmazenado - Hash bcrypt salvo no banco.
 * @returns {Promise<boolean>} Indica se a senha corresponde ao hash.
 */
export async function compararSenha(senha, hashArmazenado) {
    validarSenha(senha);

    if (
        typeof hashArmazenado !== 'string' ||
        hashArmazenado.length === 0
    ) {
        throw new TypeError('O hash armazenado deve ser uma string válida.');
    }

    // A comparação é realizada pelo próprio bcrypt.
    return bcrypt.compare(senha, hashArmazenado);
}

// Exportação padrão para permitir a utilização agrupada dos métodos.
export default {
    hashSenha,
    compararSenha,
};
