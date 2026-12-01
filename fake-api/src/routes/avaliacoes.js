import express from 'express';
import { avaliacaoService } from '../services.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const schemas = {
  criar: {
    body: {
      produtoId: { type: 'uuid', required: true },
      nota: { type: 'positiveInteger', required: true },
      comentario: { type: 'string', required: false, max: 500 },
    },
  },
};

router.post('/', validate(schemas.criar), asyncHandler(async (req, res) => {
  const { produtoId, nota, comentario } = req.body;
  const { usuarioId } = req.query;
  if (!usuarioId) return res.status(400).json({ erro: 'usuarioId é obrigatório.' });
  res.status(201).json(avaliacaoService.criar(produtoId, usuarioId, nota, comentario));
}));

router.get('/produto/:id', asyncHandler(async (req, res) => res.json(avaliacaoService.listarPorProduto(req.params.id))));
router.get('/media/:id', asyncHandler(async (req, res) => res.json(avaliacaoService.mediaPorProduto(req.params.id))));
router.get('/usuario', asyncHandler(async (req, res) => {
  if (!req.query.usuarioId) return res.status(400).json({ erro: 'usuarioId é obrigatório.' });
  res.json(avaliacaoService.listarPorUsuario(req.query.usuarioId));
}));
router.delete('/:id', asyncHandler(async (req, res) => {
  avaliacaoService.deletar(req.params.id);
  res.status(204).send();
}));

export default router;
