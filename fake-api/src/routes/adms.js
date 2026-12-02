import express from 'express';
import { admService } from '../services.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const schemas = {
  buscarPorUsername: { query: { username: { type: 'string', required: true, min: 1, max: 100 } } },
  porId: { params: { id: { type: 'uuid', required: true } } },
  atualizar: {
    params: { id: { type: 'uuid', required: true } },
    body: {
      username: { type: 'string', required: true, min: 3, max: 50 },
      email: { type: 'email', required: true },
      password: { type: 'string', min: 6 },
    },
  },
};

router.get('/', asyncHandler(async (_req, res) => res.json(admService.listar())));
router.get('/search', validate(schemas.buscarPorUsername), asyncHandler(async (req, res) => res.json(admService.buscarPorUsername(req.query.username))));
router.get('/:id', validate(schemas.porId), asyncHandler(async (req, res) => res.json(admService.buscarPorId(req.params.id))));
// Cadastro de ADM é desabilitado na API original.
router.post('/', asyncHandler(async (_req, res) => res.status(403).json({ erro: 'Cadastro de administrador não é permitido.' })));
router.put('/:id', validate(schemas.atualizar), asyncHandler(async (req, res) => res.json(admService.atualizar(req.params.id, req.body))));
router.delete('/:id', validate(schemas.porId), asyncHandler(async (req, res) => {
  admService.deletar(req.params.id);
  res.status(204).send();
}));

export default router;
