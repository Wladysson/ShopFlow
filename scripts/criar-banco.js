
/**
 * Script de criação e inicialização do banco de dados.
 *
 * Responsabilidades:
 * - Carregar a configuração do ambiente.
 * - Abrir a conexão com o banco SQLite.
 * - Executar o esquema de criação das tabelas.
 * - Criar os índices necessários para otimizar consultas.
 * - Encerrar a conexão após a execução.
 *
 * Integrações:
 * - config/ambiente.js: configuração das variáveis de ambiente.
 * - config/database.js: conexão com o SQLite.
 * - database/schema.sql: definição das tabelas.
 * - database/indexes.sql: definição dos índices.
 *
 * Este script não insere dados iniciais.
 * Para isso, deve ser utilizado o script seed.js.
 */

// Carrega as variáveis de ambiente antes de inicializar o banco.
import '../src/config/ambiente.js';

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import database, { fecharBanco } from '../src/config/database.js';

import logger from '../src/utils/logger.js';

// Obtém o diretório atual do script para resolver os arquivos SQL.
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Define os caminhos dos arquivos SQL utilizados na inicialização.
const CAMINHO_SCHEMA = resolve(
    __dirname,
    '../src/database/schema.sql'
);

const CAMINHO_INDICES = resolve(
    __dirname,
    '../src/database/indexes.sql'
);

// Lê o conteúdo de um arquivo SQL em formato UTF-8.
function carregarArquivoSQL(caminho) {
    try {
        return readFileSync(caminho, 'utf8');
    } catch (erro) {
        // Encaminha o erro de leitura para o tratamento principal.
        logger.error('Não foi possível carregar o arquivo SQL.', {
            arquivo: caminho,
            codigo: erro.code,
        });

        throw erro;
    }
}

// Executa o esquema e os índices em uma única transação.
function criarEstruturaBanco() {
    // Carrega as definições de tabelas e índices.
    const schemaSQL = carregarArquivoSQL(CAMINHO_SCHEMA);
    const indicesSQL = carregarArquivoSQL(CAMINHO_INDICES);

    // Executa todas as instruções de forma atômica.
    const transacao = database.transaction(() => {
        database.exec(schemaSQL);
        database.exec(indicesSQL);
    });

    transacao();
}

// Controla o processo de inicialização do banco.
function executar() {
    try {
        logger.info('Iniciando a criação da estrutura do banco de dados.');

        criarEstruturaBanco();

        logger.info('Estrutura do banco de dados criada com sucesso.');
    } catch (erro) {
        logger.error('Falha ao criar a estrutura do banco de dados.', {
            codigo: erro.code,
            mensagem: erro.message,
        });

        // Define código de saída diferente de zero para indicar falha.
        process.exitCode = 1;
    } finally {
        // Fecha a conexão para evitar que o processo permaneça ativo.
        fecharBanco();
    }
}

// Executa o script quando chamado diretamente.
executar();
