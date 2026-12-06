
/**
 * Script de inserção dos dados iniciais.
 *
 * Responsabilidades:
 * - Carregar a configuração do ambiente.
 * - Abrir a conexão com o banco SQLite.
 * - Executar o arquivo SQL de seed.
 * - Inserir categorias e produtos iniciais.
 * - Encerrar a conexão após a execução.
 *
 * Integrações:
 * - config/ambiente.js: configuração das variáveis de ambiente.
 * - config/database.js: conexão com o SQLite.
 * - database/seed.sql: dados iniciais da aplicação.
 *
 * Este script não cria tabelas ou índices.
 * A estrutura deve ser criada previamente com criar-banco.js.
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

// Define o caminho do arquivo SQL com os dados iniciais.
const CAMINHO_SEED = resolve(
    __dirname,
    '../src/database/seed.sql'
);

// Carrega o conteúdo do arquivo SQL.
function carregarSeed() {
    try {
        return readFileSync(CAMINHO_SEED, 'utf8');
    } catch (erro) {
        // Registra a falha sem expor informações sensíveis.
        logger.error('Não foi possível carregar o arquivo de seed.', {
            arquivo: CAMINHO_SEED,
            codigo: erro.code,
        });

        throw erro;
    }
}

// Executa os comandos SQL do seed em uma transação.
function inserirDadosIniciais() {
    const seedSQL = carregarSeed();

    // Garante que as inserções sejam concluídas integralmente.
    const transacao = database.transaction(() => {
        database.exec(seedSQL);
    });

    transacao();
}

// Controla a execução do processo de seed.
function executar() {
    try {
        logger.info('Iniciando a inserção dos dados iniciais.');

        inserirDadosIniciais();

        logger.info('Dados iniciais inseridos com sucesso.');
    } catch (erro) {
        logger.error('Falha ao inserir os dados iniciais.', {
            codigo: erro.code,
            mensagem: erro.message,
        });

        // Informa ao sistema operacional que a execução falhou.
        process.exitCode = 1;
    } finally {
        // Libera a conexão SQLite ao finalizar o script.
        fecharBanco();
    }
}

// Executa o seed quando o script é iniciado diretamente.
executar();
