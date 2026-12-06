/*
 *
 * Responsabilidades:
 * - Criar e configurar a instância principal do Express.
 * - Registrar os middlewares globais de segurança e processamento HTTP.
 * - Configurar CORS e limitação de requisições.
 * - Disponibilizar os arquivos estáticos do frontend.
 * - Registrar as rotas dos módulos da aplicação.
 * - Centralizar o tratamento de rotas inexistentes e erros.
 *
 * Integrações:
 * - config/cors.js: configuração de origem das requisições.
 * - config/rate-limit.js: limitação de requisições.
 * - middlewares/: autenticação, registro e tratamento de erros.
 * - modules/: rotas de autenticação, usuários, categorias, produtos,
 *   carrinho, pedidos, endereços e relatórios.
 *
 * Segurança:
 * - Helmet configura cabeçalhos HTTP de segurança.
 * - CORS restringe as origens autorizadas.
 * - Rate limiting reduz o risco de abuso da API.
 * - JSON é processado com limite de tamanho.
 * - A autorização das operações permanece sob responsabilidade dos módulos.
 */

// Importações nativas para resolver caminhos independentemente do diretório de execução.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Dependências responsáveis pela camada HTTP.
import express from 'express';
import helmet from 'helmet';

// Configurações centralizadas da aplicação.
import corsConfig from './config/cors.js';
import { limiterGeral } from './config/rate-limit.js';

// Middlewares globais de observabilidade e tratamento de rotas.
import { registrarRequisicao } from './middlewares/registrar-requisicao.js';
import { rotaNaoEncontrada } from './middlewares/rota-nao-encontrada.js';
import { tratarErros } from './middlewares/tratar-erros.js';

// Rotas dos módulos da aplicação.
import authRoutes from './modules/auth/auth.routes.js';
import usuarioRoutes from './modules/usuarios/usuario.routes.js';
import categoriaRoutes from './modules/categorias/categoria.routes.js';
import produtoRoutes from './modules/produtos/produto.routes.js';
import carrinhoRoutes from './modules/carrinho/carrinho.routes.js';
import pedidoRoutes from './modules/pedidos/pedido.routes.js';
import enderecoRoutes from './modules/enderecos/endereco.routes.js';
import relatorioRoutes from './modules/relatorios/relatorio.routes.js';

// Resolve o diretório atual do módulo para localizar corretamente o frontend.
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Prefixo único utilizado pelas rotas da API.
const PREFIXO_API = '/api/v1';

// Cria a instância principal do Express.
const app = express();

// Identifica o ambiente para aplicar configurações específicas quando necessário.
const ambienteProducao = process.env.NODE_ENV === 'production';

// Desabilita a identificação padrão do Express nos cabeçalhos HTTP.
app.disable('x-powered-by');

// Confia apenas na configuração explícita de proxy quando necessário.
// TODO: configurar TRUST_PROXY no ambiente caso a aplicação seja publicada atrás de proxy reverso.
if (ambienteProducao) {
  app.set('trust proxy', 1);
}

// Configura cabeçalhos HTTP de segurança.
// A política CSP permite os recursos locais utilizados pelo frontend.
// O HSTS é aplicado pelo Helmet em ambiente de produção.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    hsts: ambienteProducao
      ? {
          maxAge: 31536000,
          includeSubDomains: true,
        }
      : false,
  }),
);

// Registra a configuração de CORS antes das rotas.
// Isso permite que o navegador valide a origem das requisições à API.
app.use(corsConfig);

// Processa requisições com conteúdo JSON e limita o tamanho do corpo recebido.
app.use(
  express.json({
    limit: '1mb',
    strict: true,
  }),
);

// Processa formulários enviados com codificação URL.
// O modo extended permite interpretar estruturas de campos aninhados.
app.use(
  express.urlencoded({
    extended: true,
    limit: '1mb',
  }),
);

// Registra informações básicas das requisições para observabilidade.
app.use(registrarRequisicao);

// Aplica a limitação geral de requisições à API.
// Limites específicos de autenticação serão configurados nas rotas correspondentes.
app.use(PREFIXO_API, limiterGeral);

// Disponibiliza os arquivos públicos do frontend.
// O caminho absoluto evita dependência do diretório em que o Node.js foi executado.
const diretorioPublico = path.resolve(__dirname, '../public');

app.use(
  express.static(diretorioPublico, {
    index: 'index.html',
    dotfiles: 'deny',
    fallthrough: true,
    maxAge: ambienteProducao ? '1d' : 0,
  }),
);

// Registra as rotas de autenticação e gerenciamento de usuários.
app.use(`${PREFIXO_API}/auth`, authRoutes);
app.use(`${PREFIXO_API}/usuarios`, usuarioRoutes);

// Registra as rotas de catálogo e gerenciamento de produtos.
app.use(`${PREFIXO_API}/categorias`, categoriaRoutes);
app.use(`${PREFIXO_API}/produtos`, produtoRoutes);

// Registra as rotas de carrinho, pedidos e endereços.
app.use(`${PREFIXO_API}/carrinho`, carrinhoRoutes);
app.use(`${PREFIXO_API}/pedidos`, pedidoRoutes);
app.use(`${PREFIXO_API}/enderecos`, enderecoRoutes);

// Registra as rotas administrativas de relatórios.
app.use(`${PREFIXO_API}/relatorios`, relatorioRoutes);

// Encaminha requisições não reconhecidas para o middleware específico.
// Deve permanecer antes do tratamento global de erros.
app.use(rotaNaoEncontrada);

// Centraliza o tratamento das exceções geradas pelas rotas e middlewares.
// Este deve ser o último middleware registrado na aplicação.
app.use(tratarErros);

// Exporta a aplicação para que server.js controle sua inicialização.
export default app;
