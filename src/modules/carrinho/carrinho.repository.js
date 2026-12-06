
/**
 * Repositório do carrinho de compras.
 *
 * Responsabilidades:
 * - Criar ou recuperar o carrinho de um usuário.
 * - Consultar itens e quantidades armazenadas.
 * - Adicionar, atualizar e remover itens.
 * - Atualizar a data de modificação do carrinho.
 *
 * Integração:
 * - config/database.js: conexão SQLite compartilhada.
 *
 * Os preços não são armazenados nos itens do carrinho.
 * Eles são consultados na tabela de produtos para refletir
 * o preço atual e serão novamente validados no fechamento do pedido.
 */

import database from '../../config/database.js';

// Recupera um carrinho pelo identificador do usuário.
function buscarPorUsuario(usuarioId) {
    return database.prepare(`
        SELECT
            id,
            usuario_id,
            status,
            criado_em,
            atualizado_em
        FROM carrinhos
        WHERE usuario_id = ?
        LIMIT 1
    `).get(usuarioId);
}

// Cria o carrinho caso ainda não exista.
// Se o carrinho anterior estiver convertido ou abandonado,
// ele é reativado e seus itens antigos são removidos.
const obterOuCriar = database.transaction((usuarioId) => {
    database.prepare(`
        INSERT INTO carrinhos (usuario_id, status)
        VALUES (?, 'ACTIVE')
        ON CONFLICT(usuario_id) DO NOTHING
    `).run(usuarioId);

    let carrinho = buscarPorUsuario(usuarioId);

    if (!carrinho) {
        throw new Error('Não foi possível criar ou recuperar o carrinho.');
    }

    if (carrinho.status !== 'ACTIVE') {
        database.prepare(`
            DELETE FROM carrinho_itens
            WHERE carrinho_id = ?
        `).run(carrinho.id);

        database.prepare(`
            UPDATE carrinhos
            SET
                status = 'ACTIVE',
                atualizado_em = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(carrinho.id);

        carrinho = buscarPorUsuario(usuarioId);
    }

    return carrinho;
});

// Lista os itens do carrinho com os dados atuais dos produtos.
function listarItens(carrinhoId) {
    return database.prepare(`
        SELECT
            ci.id,
            ci.carrinho_id,
            ci.produto_id,
            ci.quantidade,
            ci.criado_em,
            ci.atualizado_em,
            p.nome AS produto_nome,
            p.descricao AS produto_descricao,
            p.preco_centavos,
            p.estoque,
            p.imagem_url,
            p.status AS produto_status
        FROM carrinho_itens ci
        INNER JOIN produtos p
            ON p.id = ci.produto_id
        WHERE ci.carrinho_id = ?
        ORDER BY ci.criado_em ASC, ci.id ASC
    `).all(carrinhoId);
}

// Consulta a quantidade atual de um produto no carrinho.
function obterQuantidadeProduto(carrinhoId, produtoId) {
    const resultado = database.prepare(`
        SELECT quantidade
        FROM carrinho_itens
        WHERE carrinho_id = ?
          AND produto_id = ?
        LIMIT 1
    `).get(carrinhoId, produtoId);

    return resultado?.quantidade ?? 0;
}

// Adiciona um item ou incrementa a quantidade já existente.
const adicionarItem = database.transaction(
    (carrinhoId, produtoId, quantidade) => {
        database.prepare(`
            INSERT INTO carrinho_itens (
                carrinho_id,
                produto_id,
                quantidade
            )
            VALUES (?, ?, ?)
            ON CONFLICT(carrinho_id, produto_id)
            DO UPDATE SET
                quantidade = carrinho_itens.quantidade + excluded.quantidade,
                atualizado_em = CURRENT_TIMESTAMP
        `).run(carrinhoId, produtoId, quantidade);

        atualizarDataCarrinho(carrinhoId);
    },
);

// Recupera um item específico pertencente ao carrinho informado.
function buscarItemPorId(carrinhoId, itemId) {
    return database.prepare(`
        SELECT
            id,
            carrinho_id,
            produto_id,
            quantidade
        FROM carrinho_itens
        WHERE carrinho_id = ?
          AND id = ?
        LIMIT 1
    `).get(carrinhoId, itemId);
}

// Atualiza a quantidade de um item.
const atualizarQuantidade = database.transaction(
    (carrinhoId, itemId, quantidade) => {
        const resultado = database.prepare(`
            UPDATE carrinho_itens
            SET
                quantidade = ?,
                atualizado_em = CURRENT_TIMESTAMP
            WHERE carrinho_id = ?
              AND id = ?
        `).run(quantidade, carrinhoId, itemId);

        if (resultado.changes > 0) {
            atualizarDataCarrinho(carrinhoId);
        }

        return resultado.changes;
    },
);

// Remove um item específico do carrinho.
const removerItem = database.transaction((carrinhoId, itemId) => {
    const resultado = database.prepare(`
        DELETE FROM carrinho_itens
        WHERE carrinho_id = ?
          AND id = ?
    `).run(carrinhoId, itemId);

    if (resultado.changes > 0) {
        atualizarDataCarrinho(carrinhoId);
    }

    return resultado.changes;
});

// Remove todos os itens do carrinho.
const limpar = database.transaction((carrinhoId) => {
    const resultado = database.prepare(`
        DELETE FROM carrinho_itens
        WHERE carrinho_id = ?
    `).run(carrinhoId);

    atualizarDataCarrinho(carrinhoId);

    return resultado.changes;
});

// Atualiza a data de modificação do carrinho.
function atualizarDataCarrinho(carrinhoId) {
    database.prepare(`
        UPDATE carrinhos
        SET atualizado_em = CURRENT_TIMESTAMP
        WHERE id = ?
    `).run(carrinhoId);
}

export {
    buscarPorUsuario,
    obterOuCriar,
    listarItens,
    obterQuantidadeProduto,
    adicionarItem,
    buscarItemPorId,
    atualizarQuantidade,
    removerItem,
    limpar,
};

export default {
    buscarPorUsuario,
    obterOuCriar,
    listarItens,
    obterQuantidadeProduto,
    adicionarItem,
    buscarItemPorId,
    atualizarQuantidade,
    removerItem,
    limpar,
};
