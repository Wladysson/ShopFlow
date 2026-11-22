
/*
 * Serviço responsável pelas regras de negócio do módulo de usuários.
 *
 * Responsabilidades:
 * - Listar usuários com paginação e filtros administrativos.
 * - Consultar e atualizar dados de usuários.
 * - Controlar o acesso aos próprios dados e aos dados de terceiros.
 * - Restringir alterações de status a administradores.
 *
 * Integrações:
 * - usuario.repository.js: persistência no SQLite.
 * - paginacao.js: cálculo de paginação.
 * - slug.js: não utilizado neste módulo.
 * - errors/: erros padronizados da aplicação.
 *
 * Segurança:
 * - Nunca retorna hashes de senha.
 * - Não permite que usuários alterem o próprio papel ou status.
 * - Restringe operações sobre terceiros a administradores.
 */

import usuarioRepository from './usuario.repository.js';

import ErroAutenticacao from '../../errors/erro-autenticacao.js';
import ErroAutorizacao from '../../errors/erro-autorizacao.js';
import ErroConflito from '../../errors/erro-conflito.js';
import ErroNaoEncontrado from '../../errors/erro-nao-encontrado.js';
import ErroValidacao from '../../errors/erro-validacao.js';

import { obterPaginacao, criarMetadadosPaginacao } from '../../utils/paginacao.js';

const PAPEL_ADMIN = 'ADMIN';
const PAPEL_CUSTOMER = 'CUSTOMER';

// Converte o registro do banco para o formato público da API.
function obterDadosPublicos(usuario) {
    return {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        papel: usuario.papel,
        ativo: usuario.ativo === 1 || usuario.ativo === true,
        criadoEm: usuario.criado_em,
        atualizadoEm: usuario.atualizado_em,
    };
}

// Confirma se a solicitação foi realizada por um usuário autenticado.
function validarSolicitante(solicitante) {
    if (!solicitante || !solicitante.id || !solicitante.papel) {
        throw new ErroAutenticacao();
    }

    if (![PAPEL_ADMIN, PAPEL_CUSTOMER].includes(solicitante.papel)) {
        throw new ErroAutorizacao('O papel do usuário não permite esta operação.');
    }
}

// Converte e valida identificadores recebidos pelas rotas.
function normalizarId(id) {
    const idNormalizado = Number(id);

    if (!Number.isSafeInteger(idNormalizado) || idNormalizado <= 0) {
        throw new ErroValidacao('O identificador do usuário é inválido.');
    }

    return idNormalizado;
}

// Impede que clientes consultem ou alterem registros de terceiros.
function validarPropriedade(usuarioId, solicitante) {
    validarSolicitante(solicitante);

    if (
        solicitante.papel !== PAPEL_ADMIN &&
        Number(solicitante.id) !== Number(usuarioId)
    ) {
        throw new ErroAutorizacao('Você não possui permissão para acessar este usuário.');
    }
}

// Garante que o registro exista antes de executar operações.
function obterUsuarioExistente(id) {
    const usuario = usuarioRepository.buscarPorId(id);

    if (!usuario) {
        throw new ErroNaoEncontrado('Usuário não encontrado.');
    }

    return usuario;
}

// Normaliza e valida os filtros da listagem administrativa.
function normalizarConsulta(consulta = {}) {
    try {
        const paginacao = obterPaginacao({
            pagina: consulta.pagina,
            limite: consulta.limite,
        });

        const filtros = {};

        if (consulta.busca) {
            filtros.busca = String(consulta.busca).trim();
        }

        if (consulta.papel) {
            if (![PAPEL_ADMIN, PAPEL_CUSTOMER].includes(consulta.papel)) {
                throw new ErroValidacao('O papel informado é inválido.');
            }

            filtros.papel = consulta.papel;
        }

        if (consulta.ativo !== undefined) {
            filtros.ativo = consulta.ativo;
        }

        return { ...paginacao, filtros };
    } catch (erro) {
        if (erro instanceof ErroValidacao) {
            throw erro;
        }

        throw new ErroValidacao('Os parâmetros de paginação são inválidos.');
    }
}

// Lista usuários e seus metadados de paginação.
async function listar(consulta = {}) {
    const { pagina, limite, offset, filtros } = normalizarConsulta(consulta);

    const resultado = usuarioRepository.listar({
        ...filtros,
        limite,
        offset,
    });

    return {
        usuarios: resultado.usuarios.map(obterDadosPublicos),
        paginacao: criarMetadadosPaginacao(resultado.total, pagina, limite),
    };
}

// Consulta um usuário respeitando as permissões do solicitante.
async function obterPorId(id, solicitante) {
    const usuarioId = normalizarId(id);

    validarPropriedade(usuarioId, solicitante);

    const usuario = obterUsuarioExistente(usuarioId);

    return obterDadosPublicos(usuario);
}

// Atualiza somente nome e e-mail.
async function atualizar(id, dados, solicitante) {
    const usuarioId = normalizarId(id);

    validarPropriedade(usuarioId, solicitante);

    const usuarioAtual = obterUsuarioExistente(usuarioId);

    // O serviço também aplica a regra, mesmo que a validação da rota seja contornada.
    if (
        !dados ||
        typeof dados !== 'object' ||
        Array.isArray(dados) ||
        Object.keys(dados).length === 0
    ) {
        throw new ErroValidacao('Informe ao menos um campo para atualização.');
    }

    const camposPermitidos = ['nome', 'email'];
    const camposRecebidos = Object.keys(dados);

    if (camposRecebidos.some((campo) => !camposPermitidos.includes(campo))) {
        throw new ErroValidacao('A atualização contém campos não permitidos.');
    }

    const atualizacao = {};

    if (dados.nome !== undefined) {
        if (typeof dados.nome !== 'string') {
            throw new ErroValidacao('O nome informado é inválido.');
        }

        const nome = dados.nome.trim();

        if (nome.length < 2 || nome.length > 120) {
            throw new ErroValidacao('O nome deve possuir entre 2 e 120 caracteres.');
        }

        atualizacao.nome = nome;
    }

    if (dados.email !== undefined) {
        if (typeof dados.email !== 'string') {
            throw new ErroValidacao('O e-mail informado é inválido.');
        }

        const email = dados.email.trim().toLowerCase();
        const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (email.length > 254 || !formatoEmail.test(email)) {
            throw new ErroValidacao('O e-mail informado é inválido.');
        }

        if (email !== usuarioAtual.email) {
            const usuarioComEmail = usuarioRepository.buscarPorEmail(email);

            if (usuarioComEmail && Number(usuarioComEmail.id) !== usuarioId) {
                throw new ErroConflito('Já existe um usuário cadastrado com este e-mail.');
            }
        }

        atualizacao.email = email;
    }

    if (Object.keys(atualizacao).length === 0) {
        return obterDadosPublicos(usuarioAtual);
    }

    try {
        const usuarioAtualizado = usuarioRepository.atualizar(usuarioId, atualizacao);

        if (!usuarioAtualizado) {
            throw new ErroNaoEncontrado('Usuário não encontrado.');
        }

        return obterDadosPublicos(usuarioAtualizado);
    } catch (erro) {
        if (erro instanceof ErroConflito || erro instanceof ErroNaoEncontrado) {
            throw erro;
        }

        throw erro;
    }
}

// Altera o status de uma conta exclusivamente por um administrador.
async function alterarStatus(id, ativo, solicitante) {
    const usuarioId = normalizarId(id);

    validarSolicitante(solicitante);

    if (solicitante.papel !== PAPEL_ADMIN) {
        throw new ErroAutorizacao('Somente administradores podem alterar o status de usuários.');
    }

    if (typeof ativo !== 'boolean') {
        throw new ErroValidacao('O status deve ser informado como verdadeiro ou falso.');
    }

    const usuarioAtual = obterUsuarioExistente(usuarioId);

    // Evita que o administrador desative a própria conta acidentalmente.
    if (Number(solicitante.id) === usuarioId && !ativo) {
        throw new ErroValidacao('Não é permitido desativar a própria conta.');
    }

    if ((usuarioAtual.ativo === 1 || usuarioAtual.ativo === true) === ativo) {
        return obterDadosPublicos(usuarioAtual);
    }

    const usuarioAtualizado = usuarioRepository.alterarStatus(usuarioId, ativo);

    if (!usuarioAtualizado) {
        throw new ErroNaoEncontrado('Usuário não encontrado.');
    }

    return obterDadosPublicos(usuarioAtualizado);
}

export default {
    listar,
    obterPorId,
    atualizar,
    alterarStatus,
};
