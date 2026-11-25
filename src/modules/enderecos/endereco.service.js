
/**
 * Serviço do módulo de endereços.
 *
 * Responsabilidades:
 * - Listar os endereços de um usuário.
 * - Consultar endereços específicos.
 * - Cadastrar e atualizar endereços.
 * - Remover endereços pertencentes ao usuário.
 * - Garantir que cada operação respeite a propriedade dos dados.
 *
 * Integrações:
 * - endereco.repository.js: persistência dos endereços.
 * - errors/: erros padronizados da aplicação.
 *
 * O identificador do usuário é obtido pelo contexto de autenticação,
 * nunca por dados enviados diretamente pelo cliente.
 */

import enderecoRepository from './endereco.repository.js';

import ErroAutenticacao from '../../errors/erro-autenticacao.js';
import ErroNaoEncontrado from '../../errors/erro-nao-encontrado.js';
import ErroValidacao from '../../errors/erro-validacao.js';

// Normaliza e valida identificadores.
function normalizarId(valor, campo = 'identificador') {
    const id = Number(valor);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ErroValidacao(`O ${campo} informado é inválido.`);
    }

    return id;
}

// Verifica se o usuário autenticado possui um identificador válido.
function validarUsuario(usuarioId) {
    const id = Number(usuarioId);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ErroAutenticacao();
    }

    return id;
}

// Converte os dados do banco para o formato público da API.
function mapearEndereco(endereco) {
    return {
        id: endereco.id,
        cep: endereco.cep,
        logradouro: endereco.logradouro,
        numero: endereco.numero,
        complemento: endereco.complemento,
        bairro: endereco.bairro,
        cidade: endereco.cidade,
        estado: endereco.estado,
        criadoEm: endereco.criado_em,
        atualizadoEm: endereco.atualizado_em,
    };
}

// Verifica se o endereço existe e pertence ao usuário.
function obterEnderecoDoUsuario(enderecoId, usuarioId) {
    const endereco = enderecoRepository.buscarPorId(
        enderecoId,
        usuarioId,
    );

    if (!endereco) {
        throw new ErroNaoEncontrado(
            'O endereço solicitado não foi encontrado.',
        );
    }

    return endereco;
}

// Lista os endereços do usuário autenticado.
async function listar(usuarioId) {
    const idUsuario = validarUsuario(usuarioId);

    const enderecos = enderecoRepository.listarPorUsuario(idUsuario);

    return enderecos.map(mapearEndereco);
}

// Consulta um endereço específico do usuário.
async function obterPorId(enderecoId, usuarioId) {
    const id = normalizarId(enderecoId, 'identificador do endereço');
    const idUsuario = validarUsuario(usuarioId);

    const endereco = obterEnderecoDoUsuario(id, idUsuario);

    return mapearEndereco(endereco);
}

// Cadastra um novo endereço para o usuário.
async function criar(usuarioId, dados) {
    const idUsuario = validarUsuario(usuarioId);

    const endereco = enderecoRepository.criar({
        usuarioId: idUsuario,
        cep: dados.cep,
        logradouro: dados.logradouro,
        numero: dados.numero,
        complemento: dados.complemento ?? null,
        bairro: dados.bairro,
        cidade: dados.cidade,
        estado: dados.estado,
    });

    return mapearEndereco(endereco);
}

// Atualiza somente os campos enviados pelo cliente.
async function atualizar(enderecoId, dados, usuarioId) {
    const id = normalizarId(enderecoId, 'identificador do endereço');
    const idUsuario = validarUsuario(usuarioId);

    const enderecoAtual = obterEnderecoDoUsuario(id, idUsuario);

    const dadosAtualizados = {
        cep: enderecoAtual.cep,
        logradouro: enderecoAtual.logradouro,
        numero: enderecoAtual.numero,
        complemento: enderecoAtual.complemento,
        bairro: enderecoAtual.bairro,
        cidade: enderecoAtual.cidade,
        estado: enderecoAtual.estado,
        ...dados,
    };

    const endereco = enderecoRepository.atualizar(
        id,
        idUsuario,
        dadosAtualizados,
    );

    return mapearEndereco(endereco);
}

// Remove um endereço pertencente ao usuário.
async function remover(enderecoId, usuarioId) {
    const id = normalizarId(enderecoId, 'identificador do endereço');
    const idUsuario = validarUsuario(usuarioId);

    obterEnderecoDoUsuario(id, idUsuario);

    enderecoRepository.remover(id, idUsuario);
}

export {
    listar,
    obterPorId,
    criar,
    atualizar,
    remover,
};

export default {
    listar,
    obterPorId,
    criar,
    atualizar,
    remover,
};
