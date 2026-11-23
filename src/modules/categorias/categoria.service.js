
/*
 * Serviço responsável pelas regras de negócio do módulo de categorias.
 *
 * Responsabilidades:
 * - Listar categorias com filtros e paginação.
 * - Consultar categorias pelo identificador.
 * - Criar categorias com slug gerado automaticamente.
 * - Atualizar dados cadastrais.
 * - Controlar a ativação e desativação de categorias.
 *
 * Integrações:
 * - categoria.repository.js: persistência no SQLite.
 * - utils/paginacao.js: cálculo dos metadados de paginação.
 * - utils/slug.js: geração e validação de slugs.
 * - errors/: erros padronizados da aplicação.
 *
 * Segurança e integridade:
 * - Não permite duplicidade de nomes ou slugs.
 * - Não expõe operações de exclusão de categorias.
 * - Mantém a integridade referencial dos produtos associados.
 * - Utiliza consultas públicas apenas para categorias ativas.
 */

import categoriaRepository from './categoria.repository.js';

import ErroConflito from '../../errors/erro-conflito.js';
import ErroNaoEncontrado from '../../errors/erro-nao-encontrado.js';
import ErroValidacao from '../../errors/erro-validacao.js';

import {
    obterPaginacao,
    criarMetadadosPaginacao,
} from '../../utils/paginacao.js';

import {
    gerarSlug,
    slugValido,
} from '../../utils/slug.js';

const STATUS_ATIVO = 'ACTIVE';
const STATUS_INATIVO = 'INACTIVE';

// Converte o registro do banco para o formato público da API.
function obterDadosPublicos(categoria) {
    return {
        id: categoria.id,
        nome: categoria.nome,
        descricao: categoria.descricao,
        slug: categoria.slug,
        status: categoria.status,
        criadoEm: categoria.criado_em,
        atualizadoEm: categoria.atualizado_em,
    };
}

// Valida e normaliza o identificador recebido pela rota.
function normalizarId(id) {
    const idNormalizado = Number(id);

    if (!Number.isSafeInteger(idNormalizado) || idNormalizado <= 0) {
        throw new ErroValidacao('O identificador da categoria é inválido.');
    }

    return idNormalizado;
}

// Garante que a categoria exista.
function obterCategoriaExistente(id) {
    const categoria = categoriaRepository.buscarPorId(id);

    if (!categoria) {
        throw new ErroNaoEncontrado('Categoria não encontrada.');
    }

    return categoria;
}

// Normaliza os filtros utilizados na listagem.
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

        if (consulta.status) {
            if (![STATUS_ATIVO, STATUS_INATIVO].includes(consulta.status)) {
                throw new ErroValidacao('O status informado é inválido.');
            }

            filtros.status = consulta.status;
        }

        return {
            ...paginacao,
            filtros,
        };
    } catch (erro) {
        if (erro instanceof ErroValidacao) {
            throw erro;
        }

        throw new ErroValidacao('Os parâmetros de paginação são inválidos.');
    }
}

// Gera um slug válido respeitando o limite definido no banco.
function gerarSlugCategoria(nome) {
    const slug = gerarSlug(nome);

    if (!slug || slug.length < 2 || slug.length > 120 || !slugValido(slug)) {
        throw new ErroValidacao(
            'Não foi possível gerar um slug válido para esta categoria.'
        );
    }

    return slug;
}

// Verifica se o nome ou slug já pertencem a outra categoria.
function verificarDuplicidade({ nome, slug, idIgnorado = null }) {
    const categoriaPorNome = categoriaRepository.buscarPorNome(nome);

    if (
        categoriaPorNome &&
        Number(categoriaPorNome.id) !== Number(idIgnorado)
    ) {
        throw new ErroConflito('Já existe uma categoria cadastrada com este nome.');
    }

    const categoriaPorSlug = categoriaRepository.buscarPorSlug(slug);

    if (
        categoriaPorSlug &&
        Number(categoriaPorSlug.id) !== Number(idIgnorado)
    ) {
        throw new ErroConflito('Já existe uma categoria cadastrada com este slug.');
    }
}

// Lista categorias respeitando os filtros e a paginação.
async function listar(consulta = {}) {
    const { pagina, limite, offset, filtros } = normalizarConsulta(consulta);

    // A listagem pública retorna somente categorias ativas por padrão.
    const filtrosConsulta = {
        ...filtros,
        status: filtros.status ?? STATUS_ATIVO,
    };

    const resultado = categoriaRepository.listar({
        ...filtrosConsulta,
        limite,
        offset,
    });

    return {
        categorias: resultado.categorias.map(obterDadosPublicos),
        paginacao: criarMetadadosPaginacao(
            resultado.total,
            pagina,
            limite
        ),
    };
}

// Consulta uma categoria pelo identificador.
async function obterPorId(id) {
    const categoriaId = normalizarId(id);
    const categoria = obterCategoriaExistente(categoriaId);

    if (categoria.status !== STATUS_ATIVO) {
        throw new ErroNaoEncontrado('Categoria não encontrada.');
    }

    return obterDadosPublicos(categoria);
}

// Cria uma nova categoria.
async function criar(dados) {
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
        throw new ErroValidacao('Os dados da categoria são inválidos.');
    }

    const nome = dados.nome.trim();
    const descricao = dados.descricao?.trim() || null;
    const slug = gerarSlugCategoria(nome);

    verificarDuplicidade({
        nome,
        slug,
    });

    try {
        const categoria = categoriaRepository.criar({
            nome,
            descricao,
            slug,
            status: STATUS_ATIVO,
        });

        return obterDadosPublicos(categoria);
    } catch (erro) {
        if (erro instanceof ErroConflito) {
            throw erro;
        }

        throw erro;
    }
}

// Atualiza os dados de uma categoria existente.
async function atualizar(id, dados) {
    const categoriaId = normalizarId(id);
    const categoriaAtual = obterCategoriaExistente(categoriaId);

    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
        throw new ErroValidacao('Os dados da categoria são inválidos.');
    }

    const atualizacao = {};

    if (dados.nome !== undefined) {
        const nome = dados.nome.trim();

        if (nome.length < 2 || nome.length > 100) {
            throw new ErroValidacao(
                'O nome deve possuir entre 2 e 100 caracteres.'
            );
        }

        const slug = gerarSlugCategoria(nome);

        verificarDuplicidade({
            nome,
            slug,
            idIgnorado: categoriaId,
        });

        atualizacao.nome = nome;
        atualizacao.slug = slug;
    }

    if (dados.descricao !== undefined) {
        atualizacao.descricao = dados.descricao.trim() || null;
    }

    if (Object.keys(atualizacao).length === 0) {
        return obterDadosPublicos(categoriaAtual);
    }

    try {
        const categoriaAtualizada = categoriaRepository.atualizar(
            categoriaId,
            atualizacao
        );

        if (!categoriaAtualizada) {
            throw new ErroNaoEncontrado('Categoria não encontrada.');
        }

        return obterDadosPublicos(categoriaAtualizada);
    } catch (erro) {
        if (
            erro instanceof ErroConflito ||
            erro instanceof ErroNaoEncontrado
        ) {
            throw erro;
        }

        throw erro;
    }
}

// Ativa ou desativa uma categoria sem excluir seus registros.
async function alterarStatus(id, ativo) {
    const categoriaId = normalizarId(id);
    const categoriaAtual = obterCategoriaExistente(categoriaId);

    if (typeof ativo !== 'boolean') {
        throw new ErroValidacao(
            'O status deve ser informado como verdadeiro ou falso.'
        );
    }

    const novoStatus = ativo ? STATUS_ATIVO : STATUS_INATIVO;

    if (categoriaAtual.status === novoStatus) {
        return obterDadosPublicos(categoriaAtual);
    }

    const categoriaAtualizada = categoriaRepository.alterarStatus(
        categoriaId,
        novoStatus
    );

    if (!categoriaAtualizada) {
        throw new ErroNaoEncontrado('Categoria não encontrada.');
    }

    return obterDadosPublicos(categoriaAtualizada);
}

export default {
    listar,
    obterPorId,
    criar,
    atualizar,
    alterarStatus,
};
