
/*
 * Valida e normaliza os dados recebidos pelas rotas do módulo de usuários.
 *
 * Responsabilidades:
 * - Validar identificadores de usuários.
 * - Validar filtros da listagem administrativa.
 * - Validar atualizações cadastrais.
 * - Validar alterações de status.
 *
 * Integrações:
 * - middlewares/validar-corpo.js: validação do corpo das requisições.
 * - middlewares/validar-parametros.js: validação dos parâmetros de rota.
 * - middlewares/validar-consulta.js: validação dos parâmetros de consulta.
 * - errors/erro-validacao.js: erros HTTP 400 padronizados.
 *
 * Segurança:
 * - Rejeita campos não permitidos nas atualizações.
 * - Não aceita alteração de papel, senha ou identificador por estas rotas.
 * - Normaliza valores antes de encaminhá-los ao serviço.
 */

import ErroValidacao from '../../errors/erro-validacao.js';

const PAPEIS_PERMITIDOS = ['CUSTOMER', 'ADMIN'];
const CAMPOS_ATUALIZACAO = ['nome', 'email'];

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

// Valida e normaliza o identificador da rota.
function validarParametrosUsuario(parametros) {
    validarObjeto(parametros);

    const id = Number(parametros.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ErroValidacao('O identificador do usuário é inválido.');
    }

    return { id: String(id) };
}

// Converte valores textuais de status para booleanos.
function normalizarStatusConsulta(valor) {
    if (valor === undefined || valor === '') {
        return undefined;
    }

    if (valor === true || valor === 'true' || valor === '1') {
        return true;
    }

    if (valor === false || valor === 'false' || valor === '0') {
        return false;
    }

    throw new ErroValidacao('O filtro de status deve ser true ou false.');
}

// Valida os filtros utilizados na listagem administrativa.
function validarConsultaUsuarios(consulta) {
    validarObjeto(consulta);

    const camposPermitidos = ['pagina', 'limite', 'busca', 'papel', 'ativo'];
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

    if (consulta.papel !== undefined && consulta.papel !== '') {
        if (
            typeof consulta.papel !== 'string' ||
            !PAPEIS_PERMITIDOS.includes(consulta.papel.toUpperCase())
        ) {
            throw new ErroValidacao('O papel informado é inválido.');
        }

        resultado.papel = consulta.papel.toUpperCase();
    }

    const ativo = normalizarStatusConsulta(consulta.ativo);

    if (ativo !== undefined) {
        resultado.ativo = ativo;
    }

    return resultado;
}

// Valida os dados cadastrais que podem ser atualizados.
function validarAtualizacaoUsuario(dados) {
    validarObjeto(dados);

    const camposRecebidos = Object.keys(dados);

    if (camposRecebidos.length === 0) {
        throw new ErroValidacao('Informe ao menos um campo para atualização.');
    }

    if (camposRecebidos.some((campo) => !CAMPOS_ATUALIZACAO.includes(campo))) {
        throw new ErroValidacao('A atualização contém campos não permitidos.');
    }

    const resultado = {};

    if (dados.nome !== undefined) {
        if (typeof dados.nome !== 'string') {
            throw new ErroValidacao('O nome deve ser um texto.');
        }

        const nome = dados.nome.trim();

        if (nome.length < 2 || nome.length > 120) {
            throw new ErroValidacao('O nome deve possuir entre 2 e 120 caracteres.');
        }

        resultado.nome = nome;
    }

    if (dados.email !== undefined) {
        if (typeof dados.email !== 'string') {
            throw new ErroValidacao('O e-mail deve ser um texto.');
        }

        const email = dados.email.trim().toLowerCase();
        const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (email.length > 254 || !formatoEmail.test(email)) {
            throw new ErroValidacao('O e-mail informado é inválido.');
        }

        resultado.email = email;
    }

    return resultado;
}

// Valida a alteração do status de ativação da conta.
function validarStatusUsuario(dados) {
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
    validarParametrosUsuario,
    validarConsultaUsuarios,
    validarAtualizacaoUsuario,
    validarStatusUsuario,
};

export default {
    validarParametrosUsuario,
    validarConsultaUsuarios,
    validarAtualizacaoUsuario,
    validarStatusUsuario,
};
