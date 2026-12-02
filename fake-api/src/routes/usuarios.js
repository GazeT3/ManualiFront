import express from 'express';
import { usuarioService } from '../services.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const schemas = {
  buscarPorUsername: { query: { username: { type: 'string', required: true, min: 1, max: 100 } } },
  porId: { params: { id: { type: 'uuid', required: true } } },
  criar: {
    body: {
      username: { type: 'string', required: true, min: 3, max: 50 },
      password: { type: 'string', required: true, min: 6 },
      email: { type: 'email', required: true },
      cep: { type: 'cep', required: true },
    },
  },
  atualizar: {
    params: { id: { type: 'uuid', required: true } },
    body: {
      username: { type: 'string', required: true, min: 3, max: 50 },
      email: { type: 'email', required: true },
      cep: { type: 'cep', required: true },
    },
  },
};

router.get('/', asyncHandler(async (_req, res) => res.json(usuarioService.listar())));
router.get('/search', validate(schemas.buscarPorUsername), asyncHandler(async (req, res) => res.json(usuarioService.buscarPorUsername(req.query.username))));
router.get('/:id', validate(schemas.porId), asyncHandler(async (req, res) => res.json(usuarioService.buscarPorId(req.params.id))));
router.post('/', validate(schemas.criar), asyncHandler(async (req, res) => {
  const usuario = usuarioService.criar(req.body);
  res.status(201).location(`/api/usuarios/${usuario.id}`).json(usuario);
}));
router.put('/:id', validate(schemas.atualizar), asyncHandler(async (req, res) => res.json(usuarioService.atualizar(req.params.id, req.body))));
router.delete('/:id', validate(schemas.porId), asyncHandler(async (req, res) => {
  usuarioService.deletar(req.params.id);
  res.status(204).send();
}));

export default router;
