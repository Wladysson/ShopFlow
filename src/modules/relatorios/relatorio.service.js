
/**
 *
 * Responsabilidades:
 * - Aplicar regras de negócio aos relatórios administrativos.
 * - Validar filtros de consulta recebidos das rotas.
 * - Gerenciar paginação dos relatórios.
 * - Converter valores monetários armazenados em centavos para reais.
 * - Padronizar os dados retornados pela camada de persistência.
 *
 * Integrações:
 * - relatorio.repository.js: consultas ao banco de dados.
 * - paginacao.js: cálculo de limites, deslocamentos e metadados.
 * - dinheiro.js: conversão de valores monetários.
 * - erros da aplicação: tratamento de parâmetros inválidos.
 */

import relatorioRepository from './relatorio.repository.js';

import ErroValidacao from '../../errors/erro-validacao.js';

import {
    obterPaginacao,
    criarMetadadosPaginacao,
} from '../../utils/paginacao.js';

import { converterParaReais } from '../../utils/dinheiro.js';

// Status que representam vendas válidas para os indicadores financeiros.
const STATUS_VENDAS_VALIDAS = Object.freeze([
    'PAID',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
]);

// Status permitidos para filtrar os relatórios de vendas.
const STATUS_PEDIDO_VALIDOS = Object.freeze([
    'PENDING',
    'PAID',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
]);

// Converte identificadores para números inteiros positivos.
function normalizarId(valor, campo = 'id') {
    const id = Number(valor);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new ErroValidacao(`O campo ${campo} deve ser um identificador válido.`);
    }

    return id;
}

// Garante que os filtros recebidos sejam um objeto válido.
function validarFiltros(filtros = {}) {
    if (
        filtros === null ||
        typeof filtros !== 'object' ||
        Array.isArray(filtros)
    ) {
        throw new ErroValidacao('Os filtros do relatório são inválidos.');
    }

    return filtros;
}

// Valida o status solicitado para o relatório de vendas.
function validarStatus(status) {
    if (status === undefined || status === null || status === '') {
        return undefined;
    }

    if (!STATUS_PEDIDO_VALIDOS.includes(status)) {
        throw new ErroValidacao('O status informado para o relatório é inválido.');
    }

    return status;
}

// Valida o intervalo de datas utilizado nos relatórios.
function validarIntervaloDatas(dataInicio, dataFim) {
    if (dataInicio !== undefined && dataInicio !== null && dataInicio !== '') {
        if (
            typeof dataInicio !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(dataInicio) ||
            Number.isNaN(Date.parse(`${dataInicio}T00:00:00.000Z`))
        ) {
            throw new ErroValidacao('A data inicial deve estar no formato AAAA-MM-DD.');
        }
    }

    if (dataFim !== undefined && dataFim !== null && dataFim !== '') {
        if (
            typeof dataFim !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(dataFim) ||
            Number.isNaN(Date.parse(`${dataFim}T00:00:00.000Z`))
        ) {
            throw new ErroValidacao('A data final deve estar no formato AAAA-MM-DD.');
        }
    }

    // Impede consultas com intervalo invertido.
    if (dataInicio && dataFim && dataInicio > dataFim) {
        throw new ErroValidacao(
            'A data inicial não pode ser posterior à data final.'
        );
    }

    return {
        dataInicio: dataInicio || undefined,
        dataFim: dataFim || undefined,
    };
}

// Converte os parâmetros de consulta em filtros padronizados.
function normalizarFiltrosVendas(consulta = {}) {
    validarFiltros(consulta);

    const intervalo = validarIntervaloDatas(
        consulta.dataInicio,
        consulta.dataFim
    );

    return {
        ...intervalo,
        status: validarStatus(consulta.status),
    };
}

// Padroniza a resposta do relatório de vendas.
function mapearVenda(venda) {
    return {
        id: venda.id,
        cliente: {
            nome: venda.cliente_nome,
            email: venda.cliente_email,
        },
        status: venda.status,
        quantidadeItens: venda.quantidade_itens,
        subtotal: converterParaReais(venda.subtotal_centavos),
        frete: converterParaReais(venda.frete_centavos),
        total: converterParaReais(venda.total_centavos),
        criadoEm: venda.criado_em,
        atualizadoEm: venda.atualizado_em,
    };
}

// Padroniza a resposta do relatório de desempenho dos produtos.
function mapearProduto(produto) {
    return {
        id: produto.id,
        nome: produto.nome,
        categoria: {
            id: produto.categoria_id,
            nome: produto.categoria_nome,
        },
        preco: converterParaReais(produto.preco_centavos),
        estoque: produto.estoque,
        status: produto.status,
        quantidadeVendida: produto.quantidade_vendida,
        receitaGerada: converterParaReais(produto.receita_centavos),
    };
}

// Serviço responsável pelos indicadores gerais do estabelecimento.
async function obterResumo() {
    const resumo = relatorioRepository.obterResumo();

    return {
        totalPedidos: resumo.total_pedidos,
        pedidosPendentes: resumo.pedidos_pendentes,
        pedidosCancelados: resumo.pedidos_cancelados,
        totalClientes: resumo.total_clientes,
        totalProdutos: resumo.total_produtos,
        produtosComEstoqueBaixo: resumo.produtos_estoque_baixo,
        receitaTotal: converterParaReais(resumo.receita_total_centavos),
        quantidadeItensVendidos: resumo.quantidade_itens_vendidos,
    };
}

// Serviço responsável pelo relatório paginado de vendas.
async function obterVendas(consulta = {}) {
    const filtros = normalizarFiltrosVendas(consulta);

    // Calcula a paginação utilizando os parâmetros validados.
    const paginacao = obterPaginacao(consulta);

    // Busca os registros e o total de vendas correspondentes aos filtros.
    const vendas = relatorioRepository.listarVendas({
        ...filtros,
        limite: paginacao.limite,
        offset: paginacao.offset,
    });

    const total = relatorioRepository.contarVendas(filtros);

    return {
        vendas: vendas.map(mapearVenda),
        paginacao: criarMetadadosPaginacao(
            total,
            paginacao.pagina,
            paginacao.limite
        ),
    };
}

// Serviço responsável pelo relatório paginado de produtos.
async function obterProdutos(consulta = {}) {
    validarFiltros(consulta);

    const paginacao = obterPaginacao(consulta);

    // Normaliza o termo de busca sem alterar os dados originais.
    const busca =
        typeof consulta.busca === 'string'
            ? consulta.busca.trim()
            : undefined;

    let categoriaId;

    // Valida a categoria quando o filtro estiver presente.
    if (
        consulta.categoriaId !== undefined &&
        consulta.categoriaId !== null &&
        consulta.categoriaId !== ''
    ) {
        categoriaId = normalizarId(consulta.categoriaId, 'categoriaId');
    }

    const filtros = {
        busca: busca || undefined,
        categoriaId,
    };

    const produtos = relatorioRepository.listarProdutos({
        ...filtros,
        limite: paginacao.limite,
        offset: paginacao.offset,
    });

    const total = relatorioRepository.contarProdutos(filtros);

    return {
        produtos: produtos.map(mapearProduto),
        paginacao: criarMetadadosPaginacao(
            total,
            paginacao.pagina,
            paginacao.limite
        ),
    };
}

export {
    obterResumo,
    obterVendas,
    obterProdutos,
};

export default {
    obterResumo,
    obterVendas,
    obterProdutos,
};
