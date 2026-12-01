import express from 'express';
import { recomendacaoService, productService } from '../services.js';
import { iaRecomendacaoService } from '../ia.js';
import * as distribuido from '../distributed.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();
const limiteDe = (q, padrao) => (q.limite ? parseInt(q.limite, 10) : padrao);

router.get('/relacionados/:id', asyncHandler(async (req, res) => res.json(recomendacaoService.produtosRelacionados(req.params.id, limiteDe(req.query, 4)))));
router.get('/mais-avaliados', asyncHandler(async (req, res) => res.json(recomendacaoService.maisAvaliados(limiteDe(req.query, 5)))));
router.get('/destaque', asyncHandler(async (req, res) => res.json(recomendacaoService.emDestaque(limiteDe(req.query, 8)))));

router.get('/ia/produto/:id', asyncHandler(async (req, res) => res.json(iaRecomendacaoService.recomendarPorProduto(req.params.id, limiteDe(req.query, 4)))));
router.post('/ia/busca', validate({
  body: { consulta: { type: 'string', required: true, min: 1 }, limite: { type: 'positiveInteger', required: false } },
}), asyncHandler(async (req, res) => {
  const { consulta, limite } = req.body || {};
  res.json(iaRecomendacaoService.buscarPorTexto(consulta, limite || 4));
}));

// ---- "Arquitetura distribuída" simulada ----
function montarPayload(body = {}) {
  const payload = {
    limitePorProduto: body.limitePorProduto, workers: body.workers, fatorExpansao: body.fatorExpansao,
    forcarParalelo: body.forcarParalelo, incluirItens: body.incluirItens,
  };
  if (body.fonte === 'catalogo') return { payload, fonteSolicitada: 'catalogo' };
  const produtos = productService.listar()
    .filter((p) => p.ativo)
    .map(({ id, nome, descricao, categoria, preco, estoque, ativo }) => ({ id, nome, descricao, categoria, preco, estoque, ativo }));
  if (produtos.length > 1) return { payload: { ...payload, produtos }, fonteSolicitada: 'banco' };
  return { payload, fonteSolicitada: 'catalogo (banco sem produtos suficientes)' };
}

const envelope = (resultado, fonteSolicitada) => ({
  origem: 'api-principal', destino: distribuido.DESTINO, comunicacao: 'HTTP/REST (JSON)', fonteSolicitada, ...resultado,
});

router.get('/distribuido/health', asyncHandler(async (_req, res) => {
  res.json({
    origem: 'api-principal', destino: distribuido.DESTINO, comunicacao: 'HTTP/REST (JSON)',
    latenciaMs: Number((1 + Math.random() * 3).toFixed(2)), servico: distribuido.health(),
  });
}));

router.post('/distribuido/relatorio/sequencial', asyncHandler(async (req, res) => {
  const { payload, fonteSolicitada } = montarPayload(req.body);
  res.json(envelope(distribuido.relatorioSequencial(payload), fonteSolicitada));
}));

router.post('/distribuido/relatorio/paralelo', asyncHandler(async (req, res) => {
  const { payload, fonteSolicitada } = montarPayload(req.body);
  res.json(envelope(distribuido.relatorioParalelo(payload), fonteSolicitada));
}));

export default router;
