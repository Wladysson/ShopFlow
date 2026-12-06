
/*
 * Valida e normaliza os dados recebidos pelas rotas de categorias.
 *
 * Responsabilidades:
 * - Validar identificadores de categorias.
 * - Validar filtros de consulta e paginação.
 * - Validar dados para criação de categorias.
 * - Validar dados para atualização cadastral.
 * - Validar alterações de status.
 *
 * Integrações:
 * - middlewares/validar-corpo.js: validação do corpo das requisições.
 * - middlewares/validar-parametros.js: validação dos parâmetros de rota.
 * - middlewares/validar-consulta.js: validação dos parâmetros de consulta.
 * - errors/erro-validacao.js: erros HTTP 400 padronizados.
 *
 * Segurança:
 * - Rejeita propriedades não permitidas.
 * - Não permite alteração direta do slug ou status pelo corpo cadastral.
 * - Normaliza os valores antes de encaminhá-los ao serviço.
 */

import ErroValidacao from '../../errors/erro-validacao.js';

const STATUS_PERMITIDOS = ['ACTIVE', 'INACTIVE'];

// Garante que o valor recebido seja um objeto.
function validarObjeto(dados) {
    if (
        !dados ||
        typeof dados !== 'object' ||
        Array.isArray(dados)
    ) {
        throw new ErroValidacao('Os dados enviados possuem um formato inválido.');
    }
}

// Valida o identificador utilizado nas rotas.
function validarParametrosCategoria(parametros) {
    validarObjeto(parametros);

    const id = Number(parametros.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ErroValidacao('O identificador da categoria é inválido.');
    }

    return {
        id: String(id),
    };
}

// Valida os parâmetros de consulta da listagem.
function validarConsultaCategorias(consulta) {
    validarObjeto(consulta);

    const camposPermitidos = [
        'pagina',
        'limite',
        'busca',
        'status',
    ];

    const camposRecebidos = Object.keys(consulta);

    if (camposRecebidos.some((campo) => !camposPermitidos.includes(campo))) {
        throw new ErroValidacao('A consulta contém parâmetros não permitidos.');
    }

    const resultado = {};

    if (consulta.pagina !== undefined) {
        resultado.pagina = consulta.pagina;
    }

    if (consulta.limite !== undefined) {
        resultado.limite = consulta.limite;
    }

    if (consulta.busca !== undefined) {
        if (typeof consulta.busca !== 'string') {
            throw new ErroValidacao('O termo de busca deve ser um texto.');
        }

        const busca = consulta.busca.trim();

        if (busca.length > 120) {
            throw new ErroValidacao('O termo de busca deve possuir no máximo 120 caracteres.');
        }

        if (busca) {
            resultado.busca = busca;
        }
    }

    if (consulta.status !== undefined && consulta.status !== '') {
        if (typeof consulta.status !== 'string') {
            throw new ErroValidacao('O status informado é inválido.');
        }

        const status = consulta.status.toUpperCase();

        if (!STATUS_PERMITIDOS.includes(status)) {
            throw new ErroValidacao('O status informado é inválido.');
        }

        resultado.status = status;
    }

    return resultado;
}

// Valida os dados necessários para criação de uma categoria.
function validarCriacaoCategoria(dados) {
    validarObjeto(dados);

    const camposPermitidos = ['nome', 'descricao'];
    const camposRecebidos = Object.keys(dados);

    if (camposRecebidos.some((campo) => !camposPermitidos.includes(campo))) {
        throw new ErroValidacao('O cadastro contém campos não permitidos.');
    }

    if (typeof dados.nome !== 'string') {
        throw new ErroValidacao('O nome da categoria é obrigatório.');
    }

    const nome = dados.nome.trim();

    if (nome.length < 2 || nome.length > 100) {
        throw new ErroValidacao('O nome deve possuir entre 2 e 100 caracteres.');
    }

    let descricao = null;

    if (dados.descricao !== undefined && dados.descricao !== null) {
        if (typeof dados.descricao !== 'string') {
            throw new ErroValidacao('A descrição deve ser um texto.');
        }

        descricao = dados.descricao.trim() || null;

        if (descricao && descricao.length > 500) {
            throw new ErroValidacao('A descrição deve possuir no máximo 500 caracteres.');
        }
    }

    return {
        nome,
        descricao,
    };
}

// Valida os campos permitidos para atualização.
function validarAtualizacaoCategoria(dados) {
    validarObjeto(dados);

    const camposPermitidos = ['nome', 'descricao'];
    const camposRecebidos = Object.keys(dados);

    if (camposRecebidos.length === 0) {
        throw new ErroValidacao('Informe ao menos um campo para atualização.');
    }

    if (camposRecebidos.some((campo) => !camposPermitidos.includes(campo))) {
        throw new ErroValidacao('A atualização contém campos não permitidos.');
    }

    const resultado = {};

    if (dados.nome !== undefined) {
        if (typeof dados.nome !== 'string') {
            throw new ErroValidacao('O nome da categoria deve ser um texto.');
        }

        const nome = dados.nome.trim();

        if (nome.length < 2 || nome.length > 100) {
            throw new ErroValidacao('O nome deve possuir entre 2 e 100 caracteres.');
        }

        resultado.nome = nome;
    }

    if (dados.descricao !== undefined) {
        if (dados.descricao !== null && typeof dados.descricao !== 'string') {
            throw new ErroValidacao('A descrição deve ser um texto.');
        }

        const descricao = dados.descricao?.trim() || null;

        if (descricao && descricao.length > 500) {
            throw new ErroValidacao('A descrição deve possuir no máximo 500 caracteres.');
        }

        resultado.descricao = descricao;
    }

    return resultado;
}

// Valida a alteração do status de uma categoria.
function validarStatusCategoria(dados) {
    validarObjeto(dados);

    const camposRecebidos = Object.keys(dados);

    if (
        camposRecebidos.length !== 1 ||
        camposRecebidos[0] !== 'ativo'
    ) {
        throw new ErroValidacao('Informe somente o campo ativo.');
    }

    if (typeof dados.ativo !== 'boolean') {
        throw new ErroValidacao('O campo ativo deve ser verdadeiro ou falso.');
    }

    return {
        ativo: dados.ativo,
    };
}

export {
    validarParametrosCategoria,
    validarConsultaCategorias,
    validarCriacaoCategoria,
    validarAtualizacaoCategoria,
    validarStatusCategoria,
};

export default {
    validarParametrosCategoria,
    validarConsultaCategorias,
    validarCriacaoCategoria,
    validarAtualizacaoCategoria,
    validarStatusCategoria,
};
