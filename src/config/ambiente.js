/*
 *
 * Responsabilidades:
 * - Carregar as variáveis definidas no arquivo .env.
 * - Definir valores padrão para configurações opcionais.
 * - Validar as variáveis obrigatórias antes da inicialização da aplicação.
 * - Validar formatos, intervalos e valores permitidos.
 * - Impedir a inicialização quando existirem configurações inválidas.
 *
 * Integrações:
 * - .env: origem das configurações locais.
 * - server.js: importa este módulo antes de iniciar o servidor.
 * - config/database.js: utiliza DATABASE_PATH para localizar o SQLite.
 * - config/jwt.js: utiliza as configurações relacionadas aos tokens.
 * - config/rate-limit.js: utiliza as configurações do ambiente.
 *
 * Segurança:
 * - Não registra valores de segredos nos logs.
 * - Exige um segredo JWT suficientemente forte fora do ambiente de testes.
 * - Valida o número de rodadas do bcrypt.
 * - Não permite que configurações obrigatórias sejam utilizadas vazias.
 */

import dotenv from 'dotenv';

// Carrega as variáveis do arquivo .env para process.env.
dotenv.config();

// Valores padrão utilizados quando as variáveis opcionais não são informadas.
const VALORES_PADRAO = {
  NODE_ENV: 'development',
  PORT: '3000',
  DATABASE_PATH: './data/shopflow.sqlite',
  JWT_EXPIRES_IN: '1h',
  BCRYPT_SALT_ROUNDS: '12',
  CORS_ORIGIN: 'http://localhost:3000',
};

// Ambientes aceitos pela aplicação.
const AMBIENTES_PERMITIDOS = ['development', 'test', 'production'];

// Lista os problemas encontrados sem revelar valores sensíveis.
const errosConfiguracao = [];

// Recupera uma variável de ambiente ou aplica seu valor padrão.
function obterVariavel(nome) {
  const valor = process.env[nome];

  if (valor === undefined || valor.trim() === '') {
    return VALORES_PADRAO[nome] ?? '';
  }

  return valor.trim();
}

// Converte um valor numérico e verifica se ele representa um inteiro válido.
function obterInteiro(nome, valor, minimo, maximo) {
  const numero = Number(valor);

  if (
    !Number.isSafeInteger(numero) ||
    numero < minimo ||
    numero > maximo
  ) {
    errosConfiguracao.push(
      `${nome} deve ser um número inteiro entre ${minimo} e ${maximo}.`,
    );

    return null;
  }

  return numero;
}

// Lê as configurações gerais da aplicação.
const NODE_ENV = obterVariavel('NODE_ENV');
const PORT = obterInteiro('PORT', obterVariavel('PORT'), 1, 65535);
const DATABASE_PATH = obterVariavel('DATABASE_PATH');

// Lê as configurações de autenticação.
const JWT_SECRET = process.env.JWT_SECRET?.trim() ?? '';
const JWT_EXPIRES_IN = obterVariavel('JWT_EXPIRES_IN');

// Lê as configurações de segurança.
const BCRYPT_SALT_ROUNDS = obterInteiro(
  'BCRYPT_SALT_ROUNDS',
  obterVariavel('BCRYPT_SALT_ROUNDS'),
  10,
  15,
);

// Lê as origens autorizadas para comunicação com a API.
const CORS_ORIGIN = obterVariavel('CORS_ORIGIN');

// Verifica se o ambiente informado pertence à lista permitida.
if (!AMBIENTES_PERMITIDOS.includes(NODE_ENV)) {
  errosConfiguracao.push(
    `NODE_ENV deve ser um dos seguintes valores: ${AMBIENTES_PERMITIDOS.join(', ')}.`,
  );
}

// Verifica se o caminho do banco foi informado.
if (!DATABASE_PATH) {
  errosConfiguracao.push('DATABASE_PATH deve ser informado.');
}

// Verifica se o segredo JWT foi configurado.
// Em desenvolvimento, o valor também deve ser fornecido explicitamente.
if (!JWT_SECRET) {
  errosConfiguracao.push('JWT_SECRET deve ser informado no arquivo .env.');
} else if (JWT_SECRET.length < 32) {
  errosConfiguracao.push(
    'JWT_SECRET deve possuir pelo menos 32 caracteres.',
  );
}

// Impede a utilização de segredos evidentemente inseguros em produção.
if (
  NODE_ENV === 'production' &&
  (JWT_SECRET === 'secret' || JWT_SECRET === 'changeme')
) {
  errosConfiguracao.push(
    'JWT_SECRET não pode utilizar um valor padrão ou conhecido em produção.',
  );
}

// Verifica se o tempo de expiração do JWT foi informado.
if (!JWT_EXPIRES_IN) {
  errosConfiguracao.push('JWT_EXPIRES_IN deve ser informado.');
}

// Valida as origens configuradas para o CORS.
if (!CORS_ORIGIN) {
  errosConfiguracao.push('CORS_ORIGIN deve ser informado.');
} else {
  const origens = CORS_ORIGIN.split(',').map((origem) => origem.trim());

  for (const origem of origens) {
    try {
      const url = new URL(origem);

      if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error('Protocolo não permitido.');
      }

      if (NODE_ENV === 'production' && url.protocol !== 'https:') {
        errosConfiguracao.push(
          'As origens do CORS em produção devem utilizar HTTPS.',
        );
      }
    } catch {
      errosConfiguracao.push(
        'CORS_ORIGIN deve conter URLs válidas separadas por vírgula.',
      );

      break;
    }
  }
}

// Interrompe a inicialização quando alguma configuração é inválida.
if (errosConfiguracao.length > 0) {
  console.error('Não foi possível inicializar o ShopFlow.');
  console.error('Verifique as seguintes configurações:');

  for (const erro of errosConfiguracao) {
    console.error(`- ${erro}`);
  }

  process.exit(1);
}

// Centraliza as configurações validadas em um único objeto.
const ambiente = Object.freeze({
  NODE_ENV,
  PORT,
  DATABASE_PATH,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  BCRYPT_SALT_ROUNDS,
  CORS_ORIGIN: CORS_ORIGIN.split(',').map((origem) => origem.trim()),
  ambienteProducao: NODE_ENV === 'production',
  ambienteTeste: NODE_ENV === 'test',
});

// Disponibiliza as configurações validadas para os demais módulos.
export default ambiente;

// Exportações individuais para facilitar o uso de configurações específicas.
export {
  NODE_ENV,
  PORT,
  DATABASE_PATH,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  BCRYPT_SALT_ROUNDS,
  CORS_ORIGIN,
};
