
/*
 *
 * Responsabilidades:
 * - Definir as origens autorizadas a acessar a API.
 * - Controlar os métodos HTTP permitidos.
 * - Definir os cabeçalhos aceitos nas requisições.
 * - Tratar requisições de preflight realizadas pelo navegador.
 * - Impedir que origens não autorizadas recebam permissão de acesso.
 *
 * Integrações:
 * - config/ambiente.js: fornece a lista de origens autorizadas.
 * - app.js: registra esta configuração como middleware global.
 * - cors: biblioteca responsável pelo processamento das políticas CORS.
 *
 * Segurança:
 * - Não utiliza a permissão global de qualquer origem.
 * - Não habilita credenciais automaticamente.
 * - Restringe métodos e cabeçalhos aos utilizados pela aplicação.
 * - Não substitui autenticação, autorização ou proteção contra CSRF.
 */

import cors from 'cors';
import ambiente from './ambiente.js';

// Lista de origens autorizadas carregada e validada pelo ambiente.
const origensPermitidas = ambiente.CORS_ORIGIN;

// Métodos HTTP utilizados pelos módulos da API.
const metodosPermitidos = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'OPTIONS',
];

// Cabeçalhos aceitos nas requisições realizadas pelo frontend.
const cabecalhosPermitidos = [
  'Content-Type',
  'Authorization',
];

// Configuração principal do CORS.
const configuracaoCors = {
  // Verifica individualmente a origem de cada requisição.
  origin(origem, callback) {
    // Requisições sem cabeçalho Origin incluem chamadas de ferramentas
    // locais e comunicação entre servidores. Elas não recebem permissão
    // CORS explícita, pois não são requisições originadas por um navegador.
    if (!origem) {
      callback(null, false);
      return;
    }

    // Compara a origem recebida com a lista definida no ambiente.
    const origemAutorizada = origensPermitidas.includes(origem);

    if (origemAutorizada) {
      callback(null, true);
      return;
    }

    // Não lança erro HTTP: apenas impede a autorização CORS da origem.
    callback(null, false);
  },

  // Define os métodos HTTP que podem ser utilizados pelo navegador.
  methods: metodosPermitidos,

  // Restringe os cabeçalhos que o navegador pode enviar.
  allowedHeaders: cabecalhosPermitidos,

  // Não expõe cabeçalhos adicionais ao JavaScript do navegador.
  exposedHeaders: [],

  // O frontend utiliza token JWT no cabeçalho Authorization,
  // portanto não precisa compartilhar cookies ou credenciais HTTP.
  credentials: false,

  // Permite que o navegador armazene o resultado do preflight por 10 minutos.
  maxAge: 600,

  // Utiliza 204 como resposta às requisições OPTIONS de preflight.
  optionsSuccessStatus: 204,
};

// Cria o middleware CORS utilizado pela aplicação Express.
const corsConfig = cors(configuracaoCors);

// Exporta a configuração pronta para registro no app.js.
export default corsConfig;
