
/**
 * Validações do módulo de endereços.
 *
 * Responsabilidades:
 * - Validar identificadores dos endereços.
 * - Validar CEP e demais dados de localização.
 * - Validar os dados de cadastro e atualização.
 * - Impedir campos adicionais não previstos pela API.
 *
 * Integrações:
 * - middlewares/validar-corpo.js: validação dos corpos.
 * - middlewares/validar-parametros.js: validação dos parâmetros.
 * - errors/erro-validacao.js: erros de entrada inválida.
 */

// Erro utilizado para entradas inválidas.
import ErroValidacao from '../../errors/erro-validacao.js';

// Estados brasileiros e Distrito Federal.
const ESTADOS_BRASILEIROS = new Set([
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE',
    'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
    'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
    'RJ', 'RN', 'RS', 'RO', 'RR', 'SC',
    'SP', 'SE', 'TO',
]);

// Campos aceitos no cadastro e na atualização.
const CAMPOS_ENDERECO = [
    'cep',
    'logradouro',
    'numero',
    'complemento',
    'bairro',
    'cidade',
    'estado',
];

// Verifica se os dados recebidos são um objeto válido.
function validarObjeto(dados) {
    if (
        dados === null ||
        typeof dados !== 'object' ||
        Array.isArray(dados)
    ) {
        throw new ErroValidacao('Os dados enviados são inválidos.');
    }
}

// Impede o recebimento de propriedades não previstas.
function validarCamposPermitidos(dados, camposPermitidos) {
    const camposInvalidos = Object.keys(dados).filter(
        (campo) => !camposPermitidos.includes(campo),
    );

    if (camposInvalidos.length > 0) {
        throw new ErroValidacao(
            'A requisição contém campos não permitidos.',
            camposInvalidos.map((campo) => ({
                campo,
                mensagem: 'Campo não permitido.',
            })),
        );
    }
}

// Valida identificadores inteiros positivos.
function validarIdentificador(valor, campo) {
    const identificador = Number(valor);

    if (
        valor === undefined ||
        valor === null ||
        valor === '' ||
        !Number.isSafeInteger(identificador) ||
        identificador <= 0
    ) {
        throw new ErroValidacao(
            `O campo ${campo} deve ser um inteiro positivo.`,
        );
    }

    return identificador;
}

// Valida textos obrigatórios e aplica limites de tamanho.
function validarTexto(valor, campo, minimo, maximo) {
    if (typeof valor !== 'string') {
        throw new ErroValidacao(`O campo ${campo} deve ser um texto.`);
    }

    const texto = valor.trim();

    if (texto.length < minimo || texto.length > maximo) {
        throw new ErroValidacao(
            `O campo ${campo} deve possuir entre ${minimo} e ${maximo} caracteres.`,
        );
    }

    return texto;
}

// Valida e normaliza o CEP brasileiro.
function validarCep(valor) {
    if (typeof valor !== 'string') {
        throw new ErroValidacao('O CEP deve ser informado como texto.');
    }

    const cep = valor.replace(/\D/g, '');

    if (!/^\d{8}$/.test(cep)) {
        throw new ErroValidacao('O CEP deve conter exatamente 8 dígitos.');
    }

    return cep;
}

// Valida o complemento, que é opcional.
function validarComplemento(valor) {
    if (valor === undefined || valor === null) {
        return null;
    }

    if (typeof valor !== 'string') {
        throw new ErroValidacao('O complemento deve ser um texto.');
    }

    const complemento = valor.trim();

    if (complemento.length > 100) {
        throw new ErroValidacao(
            'O complemento deve possuir no máximo 100 caracteres.',
        );
    }

    return complemento || null;
}

// Valida a sigla de uma unidade federativa brasileira.
function validarEstado(valor) {
    if (typeof valor !== 'string') {
        throw new ErroValidacao('O estado deve ser informado como texto.');
    }

    const estado = valor.trim().toUpperCase();

    if (!ESTADOS_BRASILEIROS.has(estado)) {
        throw new ErroValidacao('A sigla do estado informada é inválida.');
    }

    return estado;
}

// Valida e normaliza os dados completos de um endereço.
function validarDadosEndereco(dados) {
    return {
        cep: validarCep(dados.cep),
        logradouro: validarTexto(
            dados.logradouro,
            'logradouro',
            2,
            150,
        ),
        numero: validarTexto(
            dados.numero,
            'numero',
            1,
            20,
        ),
        complemento: validarComplemento(dados.complemento),
        bairro: validarTexto(
            dados.bairro,
            'bairro',
            2,
            100,
        ),
        cidade: validarTexto(
            dados.cidade,
            'cidade',
            2,
            100,
        ),
        estado: validarEstado(dados.estado),
    };
}

// Valida o parâmetro utilizado nas rotas de endereço.
function validarParametrosEndereco(parametros) {
    validarObjeto(parametros);

    return {
        id: validarIdentificador(parametros.id, 'id'),
    };
}

// Valida os dados para cadastro de endereço.
function validarCriacaoEndereco(dados) {
    validarObjeto(dados);
    validarCamposPermitidos(dados, CAMPOS_ENDERECO);

    return validarDadosEndereco(dados);
}

// Valida os dados para atualização de endereço.
function validarAtualizacaoEndereco(dados) {
    validarObjeto(dados);
    validarCamposPermitidos(dados, CAMPOS_ENDERECO);

    if (Object.keys(dados).length === 0) {
        throw new ErroValidacao(
            'Informe pelo menos um campo para atualizar o endereço.',
        );
    }

    // Mantém os dados completos para preservar a consistência do registro.
    // O serviço deve combinar os novos valores com os valores existentes
    // antes de enviar a atualização ao repositório.
    return validarDadosEndereco(dados);
}

export {
    validarParametrosEndereco,
    validarCriacaoEndereco,
    validarAtualizacaoEndereco,
};

export default {
    validarParametrosEndereco,
    validarCriacaoEndereco,
    validarAtualizacaoEndereco,
};
