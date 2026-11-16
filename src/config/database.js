
/*
 * ShopFlow - Configuração da conexão com o banco de dados
 *
 * Responsabilidades:
 * - Criar e configurar a conexão com o banco SQLite.
 * - Utilizar o caminho definido nas variáveis de ambiente.
 * - Habilitar as restrições de integridade referencial.
 * - Configurar parâmetros de desempenho e concorrência.
 * - Disponibilizar uma instância compartilhada para os repositórios.
 * - Permitir o encerramento controlado da conexão.
 */

import Database from 'better-sqlite3';
import path from 'node:path';
import { mkdirSync } from 'node:fs';

import ambiente from './ambiente.js';

// Armazena a instância única da conexão utilizada pela aplicação.
let banco = null;

// Resolve o caminho do arquivo SQLite a partir da raiz do projeto.
function obterCaminhoBanco() {
  const caminhoConfigurado = ambiente.DATABASE_PATH;

  // Permite utilizar um banco em memória durante testes automatizados.
  if (caminhoConfigurado === ':memory:') {
    return caminhoConfigurado;
  }

  // Converte caminhos relativos em absolutos para evitar ambiguidades.
  return path.resolve(process.cwd(), caminhoConfigurado);
}

// Garante que o diretório onde o banco será armazenado exista.
function prepararDiretorioBanco(caminhoBanco) {
  // Bancos em memória não precisam de diretório no sistema de arquivos.
  if (caminhoBanco === ':memory:') {
    return;
  }

  const diretorio = path.dirname(caminhoBanco);

  // Cria os diretórios intermediários caso ainda não existam.
  mkdirSync(diretorio, {
    recursive: true,
  });
}

// Configura as propriedades essenciais de integridade e concorrência.
function configurarBanco(conexao) {
  // Habilita a verificação das chaves estrangeiras em todas as conexões.
  conexao.pragma('foreign_keys = ON');

  // Define o tempo máximo de espera para operações bloqueadas.
  conexao.pragma('busy_timeout = 5000');

  // Utiliza WAL para melhorar a convivência entre operações de leitura e escrita.
  // O SQLite ajusta automaticamente o modo quando o banco é mantido em memória.
  conexao.pragma('journal_mode = WAL');

  // Equilibra desempenho e segurança das transações utilizando o modo NORMAL.
  conexao.pragma('synchronous = NORMAL');
}

// Cria a conexão SQLite e aplica as configurações necessárias.
function criarConexao() {
  const caminhoBanco = obterCaminhoBanco();

  try {
    // Prepara o diretório antes de abrir o arquivo do banco.
    prepararDiretorioBanco(caminhoBanco);

    // Cria a conexão utilizando o caminho definido no ambiente.
    const conexao = new Database(caminhoBanco, {
      timeout: 5000,
      fileMustExist: false,
    });

    // Aplica as configurações de integridade e desempenho.
    configurarBanco(conexao);

    console.info('Conexão com o banco de dados SQLite estabelecida.');

    return conexao;
  } catch (erro) {
    // Não permite que a aplicação continue com uma conexão inválida.
    console.error('Não foi possível estabelecer a conexão com o banco SQLite.');
    console.error(`Código do erro: ${erro.code ?? 'não identificado'}.`);

    throw erro;
  }
}

// Inicializa a conexão somente quando ainda não existe uma instância ativa.
function obterBanco() {
  if (!banco || !banco.open) {
    banco = criarConexao();
  }

  return banco;
}

// Disponibiliza a conexão compartilhada para os repositórios.
const database = obterBanco();

// Encerra a conexão quando solicitado pelo ciclo de vida da aplicação.
function fecharBanco() {
  if (!banco || !banco.open) {
    return;
  }

  try {
    // Fecha a conexão e libera os recursos associados ao SQLite.
    banco.close();

    console.info('Conexão com o banco de dados encerrada.');
  } catch (erro) {
    console.error('Não foi possível encerrar a conexão com o banco SQLite.');
    console.error(`Código do erro: ${erro.code ?? 'não identificado'}.`);

    throw erro;
  }
}

// Exporta a instância padrão para utilização pelos repositórios.
export default database;

// Exporta operações auxiliares para scripts e gerenciamento do ciclo de vida.
export {
  obterBanco,
  fecharBanco,
};
