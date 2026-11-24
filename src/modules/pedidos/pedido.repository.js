
/**
 * Repositório do módulo de pedidos.
 *
 * Responsabilidades:
 * - Consultar pedidos e seus itens.
 * - Listar pedidos com filtros e paginação.
 * - Criar pedidos dentro de transações SQLite.
 * - Validar endereço, produtos e estoque durante a criação.
 * - Registrar snapshots dos dados do cliente, endereço e produtos.
 * - Atualizar status e registrar seu histórico.
 * - Restaurar o estoque quando um pedido é cancelado.
 *
 * Integração:
 * - config/database.js: conexão SQLite compartilhada.
 *
 * Os valores monetários são armazenados em centavos.
 * Os preços e os dados históricos são obtidos diretamente do banco.
 */

import database from '../../config/database.js';

import ErroConflito from '../../errors/erro-conflito.js';
import ErroNaoEncontrado from '../../errors/erro-nao-encontrado.js';

const FRETE_CENTAVOS = 0;

// Consulta um pedido pelo identificador.
function buscarPorId(pedidoId) {
    return database.prepare(`
        SELECT
            id,
            usuario_id,
            endereco_id,
            status,
            subtotal_centavos,
            frete_centavos,
            total_centavos,
            cliente_nome,
            cliente_email,
            endereco_cep,
            endereco_logradouro,
            endereco_numero,
            endereco_complemento,
            endereco_bairro,
            endereco_cidade,
            endereco_estado,
            criado_em,
            atualizado_em
        FROM pedidos
        WHERE id = ?
        LIMIT 1
    `).get(pedidoId);
}

// Lista os itens preservando os dados históricos de cada produto.
function listarItens(pedidoId) {
    return database.prepare(`
        SELECT
            id,
            pedido_id,
            produto_id,
            produto_nome,
            preco_unitario_centavos,
            quantidade,
            subtotal_centavos,
            criado_em
        FROM pedido_itens
        WHERE pedido_id = ?
        ORDER BY id ASC
    `).all(pedidoId);
}

// Lista pedidos aplicando filtros e paginação.
function listar({
    usuarioId,
    status,
    limite,
    offset,
}) {
    const condicoes = [];
    const parametros = [];

    if (usuarioId !== undefined) {
        condicoes.push('usuario_id = ?');
        parametros.push(usuarioId);
    }

    if (status !== undefined) {
        condicoes.push('status = ?');
        parametros.push(status);
    }

    const where = condicoes.length > 0
        ? `WHERE ${condicoes.join(' AND ')}`
        : '';

    const pedidos = database.prepare(`
        SELECT
            id,
            usuario_id,
            endereco_id,
            status,
            subtotal_centavos,
            frete_centavos,
            total_centavos,
            cliente_nome,
            cliente_email,
            endereco_cep,
            endereco_logradouro,
            endereco_numero,
            endereco_complemento,
            endereco_bairro,
            endereco_cidade,
            endereco_estado,
            criado_em,
            atualizado_em
        FROM pedidos
        ${where}
        ORDER BY criado_em DESC, id DESC
        LIMIT ?
        OFFSET ?
    `).all(...parametros, limite, offset);

    const resultadoTotal = database.prepare(`
        SELECT COUNT(*) AS total
        FROM pedidos
        ${where}
    `).get(...parametros);

    return {
        pedidos,
        total: resultadoTotal.total,
    };
}

// Cria o pedido e todos os seus itens em uma única transação.
const criar = database.transaction(({
    usuarioId,
    enderecoId,
    itens,
}) => {
    // Confirma que o usuário existe e está ativo.
    const usuario = database.prepare(`
        SELECT id, nome, email, ativo
        FROM usuarios
        WHERE id = ?
        LIMIT 1
    `).get(usuarioId);

    if (!usuario || usuario.ativo !== 1) {
        throw new ErroNaoEncontrado(
            'O usuário não foi encontrado ou está inativo.',
        );
    }

    // O endereço precisa pertencer ao próprio usuário.
    const endereco = database.prepare(`
        SELECT
            id,
            usuario_id,
            cep,
            logradouro,
            numero,
            complemento,
            bairro,
            cidade,
            estado
        FROM enderecos
        WHERE id = ?
          AND usuario_id = ?
        LIMIT 1
    `).get(enderecoId, usuarioId);

    if (!endereco) {
        throw new ErroNaoEncontrado(
            'O endereço informado não foi encontrado.',
        );
    }

    let subtotalCentavos = 0;
    const produtosValidados = [];

    // Consulta os dados reais de cada produto e verifica seu estoque.
    for (const item of itens) {
        const produto = database.prepare(`
            SELECT
                id,
                nome,
                preco_centavos,
                estoque,
                status
            FROM produtos
            WHERE id = ?
            LIMIT 1
        `).get(item.produtoId);

        if (!produto) {
            throw new ErroNaoEncontrado(
                `O produto ${item.produtoId} não foi encontrado.`,
            );
        }

        if (produto.status !== 'ACTIVE') {
            throw new ErroConflito(
                `O produto "${produto.nome}" não está disponível.`,
            );
        }

        if (produto.estoque < item.quantidade) {
            throw new ErroConflito(
                `Estoque insuficiente para o produto "${produto.nome}".`,
            );
        }

        const precoUnitario = Number(produto.preco_centavos);
        const quantidade = Number(item.quantidade);
        const subtotalItem = precoUnitario * quantidade;

        if (!Number.isSafeInteger(subtotalItem)) {
            throw new ErroConflito(
                `O valor do produto "${produto.nome}" ultrapassa o limite permitido.`,
            );
        }

        subtotalCentavos += subtotalItem;

        if (!Number.isSafeInteger(subtotalCentavos)) {
            throw new ErroConflito(
                'O valor total do pedido ultrapassa o limite permitido.',
            );
        }

        produtosValidados.push({
            produto,
            quantidade,
            precoUnitario,
            subtotalItem,
        });
    }

    const totalCentavos = subtotalCentavos + FRETE_CENTAVOS;

    if (!Number.isSafeInteger(totalCentavos)) {
        throw new ErroConflito('O total do pedido é inválido.');
    }

    // Salva os dados do cliente e do endereço como snapshots históricos.
    const resultadoPedido = database.prepare(`
        INSERT INTO pedidos (
            usuario_id,
            endereco_id,
            status,
            subtotal_centavos,
            frete_centavos,
            total_centavos,
            cliente_nome,
            cliente_email,
            endereco_cep,
            endereco_logradouro,
            endereco_numero,
            endereco_complemento,
            endereco_bairro,
            endereco_cidade,
            endereco_estado
        )
        VALUES (
            ?, ?, 'PENDING', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
    `).run(
        usuarioId,
        enderecoId,
        subtotalCentavos,
        FRETE_CENTAVOS,
        totalCentavos,
        usuario.nome,
        usuario.email,
        endereco.cep,
        endereco.logradouro,
        endereco.numero,
        endereco.complemento,
        endereco.bairro,
        endereco.cidade,
        endereco.estado,
    );

    const pedidoId = Number(resultadoPedido.lastInsertRowid);

    const inserirItem = database.prepare(`
        INSERT INTO pedido_itens (
            pedido_id,
            produto_id,
            produto_nome,
            preco_unitario_centavos,
            quantidade,
            subtotal_centavos
        )
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    const atualizarEstoque = database.prepare(`
        UPDATE produtos
        SET
            estoque = estoque - ?,
            atualizado_em = CURRENT_TIMESTAMP
        WHERE id = ?
          AND status = 'ACTIVE'
          AND estoque >= ?
    `);

    // Registra cada item e reserva o estoque correspondente.
    for (const item of produtosValidados) {
        const resultadoEstoque = atualizarEstoque.run(
            item.quantidade,
            item.produto.id,
            item.quantidade,
        );

        if (resultadoEstoque.changes !== 1) {
            throw new ErroConflito(
                `O estoque do produto "${item.produto.nome}" foi alterado. Tente novamente.`,
            );
        }

        inserirItem.run(
            pedidoId,
            item.produto.id,
            item.produto.nome,
            item.precoUnitario,
            item.quantidade,
            item.subtotalItem,
        );
    }

    // Registra o estado inicial do pedido.
    database.prepare(`
        INSERT INTO pedido_status_historico (
            pedido_id,
            status_anterior,
            status_novo,
            observacao
        )
        VALUES (?, NULL, 'PENDING', ?)
    `).run(
        pedidoId,
        'Pedido criado.',
    );

    return pedidoId;
});

// Atualiza o status e registra o histórico na mesma transação.
const alterarStatus = database.transaction(({
    pedidoId,
    statusAnterior,
    statusNovo,
    usuarioId,
}) => {
    const pedido = database.prepare(`
        SELECT id, status
        FROM pedidos
        WHERE id = ?
        LIMIT 1
    `).get(pedidoId);

    if (!pedido) {
        throw new ErroNaoEncontrado('O pedido solicitado não foi encontrado.');
    }

    // Evita sobrescrever uma alteração feita por outra operação.
    if (pedido.status !== statusAnterior) {
        throw new ErroConflito(
            'O status do pedido foi alterado. Atualize os dados e tente novamente.',
        );
    }

    // Devolve ao estoque os produtos de um pedido cancelado.
    if (statusNovo === 'CANCELLED') {
        const itens = database.prepare(`
            SELECT produto_id, quantidade
            FROM pedido_itens
            WHERE pedido_id = ?
              AND produto_id IS NOT NULL
        `).all(pedidoId);

        const restaurarEstoque = database.prepare(`
            UPDATE produtos
            SET
                estoque = estoque + ?,
                atualizado_em = CURRENT_TIMESTAMP
            WHERE id = ?
        `);

        for (const item of itens) {
            restaurarEstoque.run(item.quantidade, item.produto_id);
        }
    }

    database.prepare(`
        UPDATE pedidos
        SET
            status = ?,
            atualizado_em = CURRENT_TIMESTAMP
        WHERE id = ?
    `).run(statusNovo, pedidoId);

    database.prepare(`
        INSERT INTO pedido_status_historico (
            pedido_id,
            status_anterior,
            status_novo,
            observacao,
            alterado_por
        )
        VALUES (?, ?, ?, ?, ?)
    `).run(
        pedidoId,
        statusAnterior,
        statusNovo,
        `Status alterado de ${statusAnterior} para ${statusNovo}.`,
        usuarioId,
    );

    return buscarPorId(pedidoId);
});

export {
    buscarPorId,
    listarItens,
    listar,
    criar,
    alterarStatus,
};

export default {
    buscarPorId,
    listarItens,
    listar,
    criar,
    alterarStatus,
};
