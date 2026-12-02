import express from 'express';
import { pedidoService } from '../services.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const schemas = {
  listar: { query: { usuarioId: { type: 'uuid', required: false }, status: { type: 'string', required: false } } },
  porId: { params: { id: { type: 'uuid', required: true } } },
  criar: {
    body: {
      itens: { type: 'array', required: true },
      cep: { type: 'cep', required: true },
      endereco: { type: 'string', required: false },
      usuarioId: { type: 'uuid', required: false },
    },
  },
  atualizarStatus: { params: { id: { type: 'uuid', required: true } }, body: { status: { type: 'string', required: true } } },
  atualizar: {
    params: { id: { type: 'uuid', required: true } },
    body: { cep: { type: 'cep', required: true }, concluido: { type: 'boolean', required: true } },
  },
};

router.get('/', validate(schemas.listar), asyncHandler(async (req, res) => {
  const { usuarioId, status } = req.query;
  res.json(pedidoService.listar({ usuarioId, status }));
}));

router.get('/:id', validate(schemas.porId), asyncHandler(async (req, res) => res.json(pedidoService.buscarPorId(req.params.id))));

router.post('/', validate(schemas.criar), asyncHandler(async (req, res) => {
  const dto = req.body;
  if (!dto.itens || dto.itens.length === 0) return res.status(400).json({ erro: 'O pedido precisa ter pelo menos um item.' });
  for (const item of dto.itens) {
    if (!item.idProduto || !item.quantidade || item.quantidade <= 0) {
      return res.status(400).json({ erro: 'Cada item deve ter idProduto e quantidade (> 0).' });
    }
  }
  const pedido = pedidoService.criar(dto);
  res.status(201).location(`/api/pedidos/${pedido.idPedido}`).json(pedido);
}));

router.patch('/:id/status', validate(schemas.atualizarStatus), asyncHandler(async (req, res) => res.json(pedidoService.atualizarStatus(req.params.id, req.body.status))));
router.put('/:id', validate(schemas.atualizar), asyncHandler(async (req, res) => res.json(pedidoService.atualizar(req.params.id, req.body))));
router.delete('/:id', validate(schemas.porId), asyncHandler(async (req, res) => {
  pedidoService.deletar(req.params.id);
  res.status(204).send();
}));

export default router;
