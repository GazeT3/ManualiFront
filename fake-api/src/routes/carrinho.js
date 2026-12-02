import express from 'express';
import { carrinhoService } from '../services.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import exigirUsuarioId from '../middleware/exigirUsuarioId.js';

const router = express.Router();

const schemas = {
  adicionar: { body: { idProduto: { type: 'uuid', required: true }, quantidade: { type: 'positiveInteger', required: true } } },
  atualizar: { body: { quantidade: { type: 'positiveInteger', required: true } } },
};

router.get('/', exigirUsuarioId, asyncHandler(async (req, res) => res.json(carrinhoService.obterOuCriar(req.usuarioId))));
router.get('/itens', exigirUsuarioId, asyncHandler(async (req, res) => res.json(carrinhoService.listarItens(req.usuarioId))));
router.post('/itens', validate(schemas.adicionar), exigirUsuarioId, asyncHandler(async (req, res) => {
  res.json(carrinhoService.adicionarItem(req.usuarioId, req.body.idProduto, req.body.quantidade));
}));
router.put('/itens/:idProduto', validate(schemas.atualizar), exigirUsuarioId, asyncHandler(async (req, res) => {
  res.json(carrinhoService.atualizarItem(req.usuarioId, req.params.idProduto, req.body.quantidade));
}));
router.delete('/itens/:idProduto', exigirUsuarioId, asyncHandler(async (req, res) => res.json(carrinhoService.removerItem(req.usuarioId, req.params.idProduto))));
router.delete('/', exigirUsuarioId, asyncHandler(async (req, res) => res.json(carrinhoService.limpar(req.usuarioId))));

export default router;
