
/**
 * Serviço do módulo de pedidos.
 *
 * Responsabilidades:
 * - Criar pedidos para clientes autenticados.
 * - Consultar pedidos com controle de propriedade.
 * - Aplicar regras de transição de status.
 * - Organizar os dados retornados pelo repositório.
 * - Gerenciar a paginação das consultas.
 *
 * Integrações:
 * - pedido.repository.js: persistência e transações.
 * - errors/: erros padronizados da aplicação.
 * - utils/paginacao.js: metadados de paginação.
 * - utils/dinheiro.js: conversão de valores monetários.
 *
 * Preços, estoque e dados históricos são determinados pelo backend.
 */

import pedidoRepository from './pedido.repository.js';

import ErroAutenticacao from '../../errors/erro-autenticacao.js';
import ErroAutorizacao from '../../errors/erro-autorizacao.js';
import ErroConflito from '../../errors/erro-conflito.js';
import ErroNaoEncontrado from '../../errors/erro-nao-encontrado.js';
import ErroValidacao from '../../errors/erro-validacao.js';

import {
    obterPaginacao,
    criarMetadadosPaginacao,
} from '../../utils/paginacao.js';

import { converterParaReais } from '../../utils/dinheiro.js';

const STATUS_PEDIDO = Object.freeze([
    'PENDING',
    'PAID',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
]);

// Define as transições permitidas entre os status dos pedidos.
const TRANSICOES_STATUS = Object.freeze({
    PENDING: ['PAID', 'CANCELLED'],
    PAID: ['PROCESSING', 'CANCELLED'],
    PROCESSING: ['SHIPPED', 'CANCELLED'],
    SHIPPED: ['DELIVERED'],
    DELIVERED: [],
    CANCELLED: [],
});

// Converte e valida identificadores recebidos.
function normalizarId(valor, campo = 'identificador') {
    const id = Number(valor);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ErroValidacao(`O ${campo} informado é inválido.`);
    }

    return id;
}

// Valida o papel do usuário autenticado.
function validarUsuario(usuario) {
    if (!usuario || !Number.isSafeInteger(Number(usuario.id))) {
        throw new ErroAutenticacao();
    }

    if (!['CUSTOMER', 'ADMIN'].includes(usuario.papel)) {
        throw new ErroAutorizacao();
    }
}

// Verifica se o usuário pode consultar determinado pedido.
function validarAcessoPedido(pedido, usuario) {
    if (usuario.papel === 'ADMIN') {
        return;
    }

    if (Number(pedido.usuario_id) !== Number(usuario.id)) {
        throw new ErroNaoEncontrado('O pedido solicitado não foi encontrado.');
    }
}

// Converte os itens armazenados para o formato público.
function mapearItem(item) {
    return {
        id: item.id,
        produtoId: item.produto_id,
        nome: item.produto_nome,
        precoUnitario: converterParaReais(
            Number(item.preco_unitario_centavos),
        ),
        quantidade: Number(item.quantidade),
        subtotal: converterParaReais(
            Number(item.subtotal_centavos),
        ),
    };
}

// Converte os dados do pedido para o formato público da API.
function mapearPedido(pedido, itens = []) {
    return {
        id: pedido.id,
        usuarioId: pedido.usuario_id,
        cliente: {
            nome: pedido.cliente_nome,
            email: pedido.cliente_email,
        },
        status: pedido.status,
        endereco: {
            cep: pedido.endereco_cep,
            logradouro: pedido.endereco_logradouro,
            numero: pedido.endereco_numero,
            complemento: pedido.endereco_complemento,
            bairro: pedido.endereco_bairro,
            cidade: pedido.endereco_cidade,
            estado: pedido.endereco_estado,
        },
        itens: itens.map(mapearItem),
        subtotal: converterParaReais(
            Number(pedido.subtotal_centavos),
        ),
        frete: converterParaReais(
            Number(pedido.frete_centavos),
        ),
        total: converterParaReais(
            Number(pedido.total_centavos),
        ),
        criadoEm: pedido.criado_em,
        atualizadoEm: pedido.atualizado_em,
    };
}

// Normaliza e valida os filtros de listagem.
function normalizarConsulta(consulta = {}) {
    const paginacao = obterPaginacao(consulta);

    const filtros = {
        status: consulta.status,
    };

    if (
        filtros.status !== undefined &&
        !STATUS_PEDIDO.includes(filtros.status)
    ) {
        throw new ErroValidacao('O status informado é inválido.');
    }

    return {
        ...paginacao,
        ...filtros,
    };
}

// Lista os pedidos do usuário ou todos os pedidos para administradores.
async function listar(consulta = {}, usuario) {
    validarUsuario(usuario);

    const filtros = normalizarConsulta(consulta);

    const resultado = pedidoRepository.listar({
        ...filtros,
        usuarioId: usuario.papel === 'ADMIN' ? undefined : usuario.id,
    });

    return {
        pedidos: resultado.pedidos.map((pedido) => mapearPedido(pedido)),
        paginacao: criarMetadadosPaginacao(
            resultado.total,
            filtros.pagina,
            filtros.limite,
        ),
    };
}

// Consulta um pedido e seus itens.
async function obterPorId(pedidoId, usuario) {
    validarUsuario(usuario);

    const id = normalizarId(pedidoId, 'identificador do pedido');

    const pedido = pedidoRepository.buscarPorId(id);

    if (!pedido) {
        throw new ErroNaoEncontrado('O pedido solicitado não foi encontrado.');
    }

    validarAcessoPedido(pedido, usuario);

    const itens = pedidoRepository.listarItens(id);

    return mapearPedido(pedido, itens);
}

// Cria um pedido com os dados do endereço e dos produtos.
async function criar(usuarioId, dados) {
    const idUsuario = normalizarId(
        usuarioId,
        'identificador do usuário',
    );

    if (!Array.isArray(dados.itens) || dados.itens.length === 0) {
        throw new ErroValidacao('O pedido deve possuir pelo menos um item.');
    }

    if (dados.itens.length > 100) {
        throw new ErroValidacao('O pedido ultrapassa o limite de itens permitido.');
    }

    const enderecoId = normalizarId(
        dados.enderecoId,
        'identificador do endereço',
    );

    // O repositório valida endereço, produtos e estoque novamente
    // dentro da transação que cria o pedido.
    const pedidoId = pedidoRepository.criar({
        usuarioId: idUsuario,
        enderecoId,
        itens: dados.itens,
    });

    const pedido = pedidoRepository.buscarPorId(pedidoId);
    const itens = pedidoRepository.listarItens(pedidoId);

    return mapearPedido(pedido, itens);
}

// Altera o status de um pedido respeitando as transições permitidas.
async function alterarStatus(pedidoId, novoStatus, usuario) {
    validarUsuario(usuario);

    if (usuario.papel !== 'ADMIN') {
        throw new ErroAutorizacao(
            'Somente administradores podem alterar o status dos pedidos.',
        );
    }

    const id = normalizarId(pedidoId, 'identificador do pedido');

    if (!STATUS_PEDIDO.includes(novoStatus)) {
        throw new ErroValidacao('O status informado é inválido.');
    }

    const pedidoAtual = pedidoRepository.buscarPorId(id);

    if (!pedidoAtual) {
        throw new ErroNaoEncontrado('O pedido solicitado não foi encontrado.');
    }

    const transicoesPermitidas = TRANSICOES_STATUS[pedidoAtual.status] ?? [];

    if (!transicoesPermitidas.includes(novoStatus)) {
        throw new ErroConflito(
            `Não é permitido alterar o pedido de ${pedidoAtual.status} para ${novoStatus}.`,
        );
    }

    pedidoRepository.alterarStatus({
        pedidoId: id,
        statusAnterior: pedidoAtual.status,
        statusNovo: novoStatus,
        usuarioId: normalizarId(usuario.id, 'identificador do administrador'),
    });

    const pedidoAtualizado = pedidoRepository.buscarPorId(id);
    const itens = pedidoRepository.listarItens(id);

    return mapearPedido(pedidoAtualizado, itens);
}

export {
    listar,
    obterPorId,
    criar,
    alterarStatus,
};

export default {
    listar,
    obterPorId,
    criar,
    alterarStatus,
};
