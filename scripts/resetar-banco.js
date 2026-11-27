
/**
 * Script de reset do banco de dados.
 *
 * Responsabilidades:
 * - Carregar a configuração do ambiente.
 * - Abrir a conexão com o banco SQLite.
 * - Remover as tabelas existentes.
 * - Recriar a estrutura do banco.
 * - Recriar os índices.
 * - Inserir os dados iniciais.
 * - Encerrar a conexão após a execução.
 *
 * Integrações:
 * - config/ambiente.js: configuração das variáveis de ambiente.
 * - config/database.js: conexão com o SQLite.
 * - database/schema.sql: definição das tabelas.
 * - database/indexes.sql: definição dos índices.
 * - database/seed.sql: dados iniciais da aplicação.
 *
 * ATENÇÃO:
 * Este script remove os dados existentes do banco.
 * Deve ser utilizado somente em ambientes de desenvolvimento
 * ou quando houver autorização explícita para resetar a base.
 */

// Carrega as variáveis de ambiente antes de inicializar o banco.
import '../src/config/ambiente.js';

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import database, { fecharBanco } from '../src/config/database.js';

import logger from '../src/utils/logger.js';

// Obtém o diretório atual do script.
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Define os caminhos dos arquivos SQL utilizados no reset.
const CAMINHO_SCHEMA = resolve(
    __dirname,
    '../src/database/schema.sql'
);

const CAMINHO_INDICES = resolve(
    __dirname,
    '../src/database/indexes.sql'
);

const CAMINHO_SEED = resolve(
    __dirname,
    '../src/database/seed.sql'
);

// Carrega o conteúdo de um arquivo SQL.
function carregarArquivoSQL(caminho) {
    try {
        return readFileSync(caminho, 'utf8');
    } catch (erro) {
        // Registra a falha de leitura e propaga o erro.
        logger.error('Não foi possível carregar um arquivo SQL.', {
            arquivo: caminho,
            codigo: erro.code,
        });

        throw erro;
    }
}

// Obtém os comandos SQL necessários para o reset.
function carregarScriptsSQL() {
    return {
        schemaSQL: carregarArquivoSQL(CAMINHO_SCHEMA),
        indicesSQL: carregarArquivoSQL(CAMINHO_INDICES),
        seedSQL: carregarArquivoSQL(CAMINHO_SEED),
    };
}

// Remove as tabelas existentes respeitando as dependências.
function removerTabelas() {
    // Desativa temporariamente as verificações de chaves estrangeiras.
    database.pragma('foreign_keys = OFF');

    try {
        const tabelas = database
            .prepare(`
                SELECT name
                FROM sqlite_master
                WHERE type = 'table'
                  AND name NOT LIKE 'sqlite_%'
            `)
            .all();

        // Remove cada tabela encontrada no banco.
        for (const tabela of tabelas) {
            const nomeTabela = tabela.name;

            // Os nomes vêm do catálogo SQLite, não de entrada do usuário.
            database.exec(`DROP TABLE IF EXISTS "${nomeTabela.replaceAll('"', '""')}"`);
        }
    } finally {
        // Restaura a integridade referencial para as próximas operações.
        database.pragma('foreign_keys = ON');
    }
}

// Executa o reset completo em uma transação.
function resetarBanco() {
    const { schemaSQL, indicesSQL, seedSQL } = carregarScriptsSQL();

    // Agrupa a exclusão, recriação e seed em uma única transação.
    const transacao = database.transaction(() => {
        removerTabelas();

        // Recria as tabelas e seus índices.
        database.exec(schemaSQL);
        database.exec(indicesSQL);

        // Insere categorias e produtos iniciais.
        database.exec(seedSQL);
    });

    transacao();
}

// Controla a execução do processo de reset.
function executar() {
    try {
        // Impede a execução acidental em ambiente de produção.
        if (process.env.NODE_ENV === 'production') {
            throw new Error(
                'O reset do banco não é permitido em ambiente de produção.'
            );
        }

        logger.warn('Iniciando o reset do banco de dados.');

        resetarBanco();

        logger.info('Banco de dados resetado com sucesso.');
    } catch (erro) {
        logger.error('Falha ao resetar o banco de dados.', {
            codigo: erro.code,
            mensagem: erro.message,
        });

        // Informa ao sistema operacional que a execução falhou.
        process.exitCode = 1;
    } finally {
        // Fecha a conexão SQLite ao finalizar o processo.
        fecharBanco();
    }
}

// Executa o reset quando o script é iniciado diretamente.
executar();
