
/*
 * Valida e normaliza os dados recebidos pelas rotas de produtos.
 *
 * Responsabilidades:
 * - Validar identificadores de produtos.
 * - Validar filtros da listagem.
 * - Validar dados para criação de produtos.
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
 * - Não permite alteração direta do slug ou status cadastral.
 * - Valida preços, estoque e URLs antes do processamento.
 */

import ErroValidacao from '../../errors/erro-validacao.js';

const CAMPOS_PRODUTO = [
    'categoriaId',
    'nome',
    'descricao',
    'preco',
    'estoque',
    'imagemUrl',
];

const CAMPOS_ATUALIZACAO = CAMPOS_PRODUTO;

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
function validarParametrosProduto(parametros) {
    validarObjeto(parametros);

    const id = Number(parametros.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ErroValidacao('O identificador do produto é inválido.');
    }

    return {
        id: String(id),
    };
}

// Valida um identificador de categoria.
function validarCategoriaId(valor) {
    const categoriaId = Number(valor);

    if (!Number.isSafeInteger(categoriaId) || categoriaId <= 0) {
        throw new ErroValidacao('A categoria informada é inválida.');
    }

    return categoriaId;
}

// Valida o preço em reais, aceitando no máximo duas casas decimais.
function validarPreco(valor) {
    if (
        typeof valor !== 'number' ||
        !Number.isFinite(valor) ||
        valor <= 0
    ) {
        throw new ErroValidacao('O preço deve ser um número maior que zero.');
    }

    const centavos = valor * 100;

    if (
        !Number.isSafeInteger(Math.round(centavos)) ||
        Math.abs(centavos - Math.round(centavos)) > 0.000001
    ) {
        throw new ErroValidacao('O preço deve possuir no máximo duas casas decimais.');
    }

    return valor;
}

// Valida a quantidade disponível em estoque.
function validarEstoque(valor) {
    if (!Number.isSafeInteger(valor) || valor < 0) {
        throw new ErroValidacao(
            'O estoque deve ser um número inteiro igual ou maior que zero.'
        );
    }

    return valor;
}

// Valida a URL opcional da imagem.
function validarImagemUrl(valor) {
    if (valor === null || valor === '') {
        return null;
    }

    if (typeof valor !== 'string') {
        throw new ErroValidacao('A URL da imagem deve ser um texto.');
    }

    const imagemUrl = valor.trim();

    if (imagemUrl.length > 2048) {
        throw new ErroValidacao('A URL da imagem deve possuir no máximo 2048 caracteres.');
    }

    try {
        const url = new URL(imagemUrl);

        if (!['http:', 'https:'].includes(url.protocol)) {
            throw new Error('Protocolo não permitido.');
        }
    } catch {
        throw new ErroValidacao('A URL da imagem informada é inválida.');
    }

    return imagemUrl;
}

// Valida a descrição opcional do produto.
function validarDescricao(valor) {
    if (valor === null) {
        return null;
    }

    if (typeof valor !== 'string') {
        throw new ErroValidacao('A descrição deve ser um texto.');
    }

    const descricao = valor.trim();

    if (descricao.length > 5000) {
        throw new ErroValidacao('A descrição deve possuir no máximo 5000 caracteres.');
    }

    return descricao || null;
}

// Valida os filtros da listagem pública.
function validarConsultaProdutos(consulta) {
    validarObjeto(consulta);

    const camposPermitidos = [
        'pagina',
        'limite',
        'busca',
        'categoriaId',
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

    if (consulta.categoriaId !== undefined && consulta.categoriaId !== '') {
        resultado.categoriaId = validarCategoriaId(consulta.categoriaId);
    }

    return resultado;
}

// Valida os dados necessários para criação de um produto.
function validarCriacaoProduto(dados) {
    validarObjeto(dados);

    const camposRecebidos = Object.keys(dados);

    if (
        camposRecebidos.some((campo) => !CAMPOS_PRODUTO.includes(campo))
    ) {
        throw new ErroValidacao('O cadastro contém campos não permitidos.');
    }

    if (dados.categoriaId === undefined) {
        throw new ErroValidacao('A categoria do produto é obrigatória.');
    }

    if (typeof dados.nome !== 'string') {
        throw new ErroValidacao('O nome do produto é obrigatório.');
    }

    const nome = dados.nome.trim();

    if (nome.length < 2 || nome.length > 180) {
        throw new ErroValidacao('O nome deve possuir entre 2 e 180 caracteres.');
    }

    if (dados.preco === undefined) {
        throw new ErroValidacao('O preço do produto é obrigatório.');
    }

    if (dados.estoque === undefined) {
        throw new ErroValidacao('O estoque do produto é obrigatório.');
    }

    return {
        categoriaId: validarCategoriaId(dados.categoriaId),
        nome,
        descricao: dados.descricao === undefined
            ? null
            : validarDescricao(dados.descricao),
        preco: validarPreco(dados.preco),
        estoque: validarEstoque(dados.estoque),
        imagemUrl: dados.imagemUrl === undefined
            ? null
            : validarImagemUrl(dados.imagemUrl),
    };
}

// Valida os campos permitidos para atualização.
function validarAtualizacaoProduto(dados) {
    validarObjeto(dados);

    const camposRecebidos = Object.keys(dados);

    if (camposRecebidos.length === 0) {
        throw new ErroValidacao('Informe ao menos um campo para atualização.');
    }

    if (
        camposRecebidos.some((campo) => !CAMPOS_ATUALIZACAO.includes(campo))
    ) {
        throw new ErroValidacao('A atualização contém campos não permitidos.');
    }

    const resultado = {};

    if (dados.categoriaId !== undefined) {
        resultado.categoriaId = validarCategoriaId(dados.categoriaId);
    }

    if (dados.nome !== undefined) {
        if (typeof dados.nome !== 'string') {
            throw new ErroValidacao('O nome do produto deve ser um texto.');
        }

        const nome = dados.nome.trim();

        if (nome.length < 2 || nome.length > 180) {
            throw new ErroValidacao('O nome deve possuir entre 2 e 180 caracteres.');
        }

        resultado.nome = nome;
    }

    if (dados.descricao !== undefined) {
        resultado.descricao = validarDescricao(dados.descricao);
    }

    if (dados.preco !== undefined) {
        resultado.preco = validarPreco(dados.preco);
    }

    if (dados.estoque !== undefined) {
        resultado.estoque = validarEstoque(dados.estoque);
    }

    if (dados.imagemUrl !== undefined) {
        resultado.imagemUrl = validarImagemUrl(dados.imagemUrl);
    }

    return resultado;
}

// Valida a alteração do status de um produto.
function validarStatusProduto(dados) {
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
    validarParametrosProduto,
    validarConsultaProdutos,
    validarCriacaoProduto,
    validarAtualizacaoProduto,
    validarStatusProduto,
};

export default {
    validarParametrosProduto,
    validarConsultaProdutos,
    validarCriacaoProduto,
    validarAtualizacaoProduto,
    validarStatusProduto,
};
