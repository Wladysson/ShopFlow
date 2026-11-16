/*
 *
 * Responsabilidades:
 * - Carregar as variáveis de ambiente antes de iniciar a aplicação.
 * - Importar a instância Express configurada em app.js.
 * - Iniciar o servidor HTTP na porta definida pelo ambiente.
 * - Tratar erros durante a inicialização do servidor.
 * - Encerrar o servidor de maneira controlada quando receber sinais do sistema.
 *
 * Integrações:
 * - config/ambiente.js: validação e carregamento das configurações.
 * - app.js: configuração da aplicação Express.
 *
 * Segurança e confiabilidade:
 * - Não expõe informações sensíveis nas mensagens de erro.
 * - Impede que o processo encerre silenciosamente durante uma falha de inicialização.
 * - Permite o encerramento controlado das conexões HTTP.
 */

// Carrega e valida as configurações antes de importar os módulos da aplicação.
import './config/ambiente.js';

import app from './app.js';

// Obtém a porta validada pelas configurações do ambiente.
const PORT = process.env.PORT;

// Referência do servidor HTTP para controlar seu encerramento.
let servidor = null;

// Evita que o processo inicie mais de uma instância do servidor.
let encerramentoIniciado = false;

// Inicia o servidor HTTP utilizando a aplicação Express configurada.
function iniciarServidor() {
  servidor = app.listen(PORT, () => {
    console.info(`ShopFlow iniciado na porta ${PORT}.`);
    console.info(`Ambiente: ${process.env.NODE_ENV}.`);
  });

  // Trata erros emitidos pelo servidor durante sua inicialização ou execução.
  servidor.on('error', (erro) => {
    console.error('Erro ao iniciar ou executar o servidor HTTP.');

    // Erros de porta ocupada ou permissões são apresentados sem expor dados internos.
    if (erro.code === 'EADDRINUSE') {
      console.error(`A porta ${PORT} já está em utilização.`);
    } else if (erro.code === 'EACCES') {
      console.error(`Sem permissão para utilizar a porta ${PORT}.`);
    } else {
      console.error(`Código do erro: ${erro.code ?? 'não identificado'}.`);
    }

    process.exitCode = 1;
  });

  return servidor;
}

// Encerra o servidor de maneira controlada quando o processo recebe um sinal.
function encerrarServidor(sinal) {
  // Impede execuções simultâneas do procedimento de encerramento.
  if (encerramentoIniciado) {
    return;
  }

  encerramentoIniciado = true;

  console.info(`Sinal ${sinal} recebido. Encerrando o ShopFlow...`);

  // Se o servidor ainda não foi iniciado, encerra diretamente o processo.
  if (!servidor) {
    process.exit(0);
    return;
  }

  // Para de aceitar novas conexões e aguarda as requisições em andamento.
  servidor.close((erro) => {
    if (erro) {
      console.error('Não foi possível encerrar o servidor corretamente.');
      console.error(`Código do erro: ${erro.code ?? 'não identificado'}.`);

      process.exitCode = 1;
      process.exit(1);
      return;
    }

    console.info('Servidor HTTP encerrado com sucesso.');
    process.exit(0);
  });
}

// Registra os sinais utilizados normalmente para interromper o processo.
process.on('SIGINT', () => encerrarServidor('SIGINT'));
process.on('SIGTERM', () => encerrarServidor('SIGTERM'));

// Inicializa a aplicação e trata eventuais falhas de inicialização.
try {
  iniciarServidor();
} catch (erro) {
  console.error('Falha ao inicializar o ShopFlow.');
  console.error(`Código do erro: ${erro.code ?? 'não identificado'}.`);

  process.exitCode = 1;
}
