import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { resetDb } from './store.js';
import usuariosRouter from './routes/usuarios.js';
import productsRouter from './routes/products.js';
import pedidosRouter from './routes/pedidos.js';
import artesaosRouter from './routes/artesaos.js';
import admsRouter from './routes/adms.js';
import authRouter from './routes/auth.js';
import carrinhoRouter from './routes/carrinho.js';
import avaliacoesRouter from './routes/avaliacoes.js';
import recomendacoesRouter from './routes/recomendacoes.js';
import adminRouter from './routes/admin.js';
import compatRouter from './routes/compat.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-usuario-id'],
    exposedHeaders: ['X-Total-Count', 'Location'],
  }));
  app.use(express.json());

  // Marca toda resposta como fake e permite simular lentidão (FAKE_LATENCY_MS).
  app.use((_req, res, next) => {
    res.set('X-Fake-Api', 'true');
    const atraso = Number(process.env.FAKE_LATENCY_MS || 0);
    if (atraso > 0) setTimeout(next, atraso);
    else next();
  });

  try {
    const swaggerDocument = YAML.load(path.join(__dirname, 'swagger.yaml'));
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
  } catch (e) {
    console.warn('Swagger indisponível:', e.message);
  }

  app.use('/api/usuarios', usuariosRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/pedidos', pedidosRouter);
  app.use('/api/artesaos', artesaosRouter);
  app.use('/api/adms', admsRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/carrinho', carrinhoRouter);
  app.use('/api/avaliacoes', avaliacoesRouter);
  app.use('/api/recomendacoes', recomendacoesRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/v1', compatRouter);

  app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

  // Só existe na fake: volta o "banco" ao estado inicial do seed.
  app.post('/__reset', (_req, res) => {
    resetDb();
    res.json({ mensagem: 'Dados restaurados para o seed inicial.' });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

export default createApp();
