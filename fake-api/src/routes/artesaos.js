import express from 'express';
import { artesaoService, paraPerfilPublico } from '../services.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import exigirDonoArtesaoOuAdm from '../middleware/exigirDonoArtesaoOuAdm.js';

const router = express.Router();

const schemas = {
  criar: {
    body: {
      username: { type: 'string', required: true, min: 3, max: 50 },
      password: { type: 'string', required: true, min: 6 },
      email: { type: 'email', required: true },
      cep: { type: 'cep', required: true },
      cpf: { type: 'cpfCnpj', required: true },
    },
  },
  buscarPorUsername: { query: { username: { type: 'string', required: true, min: 1, max: 100 } } },
  porId: { params: { id: { type: 'uuid', required: true } } },
  atualizar: {
    params: { id: { type: 'uuid', required: true } },
    body: {
      username: { type: 'string', required: true, min: 3, max: 50 },
      email: { type: 'email', required: true },
      cep: { type: 'cep', required: true },
      cpf: { type: 'cpfCnpj', required: true },
    },
  },
};

// GETs públicos devolvem só o perfil público (sem CPF, e-mail, CEP, telefone).
router.get('/', asyncHandler(async (_req, res) => res.json(artesaoService.listar().map(paraPerfilPublico))));
router.get('/search', validate(schemas.buscarPorUsername), asyncHandler(async (req, res) => res.json(paraPerfilPublico(artesaoService.buscarPorUsername(req.query.username)))));
router.get('/:id', validate(schemas.porId), asyncHandler(async (req, res) => res.json(paraPerfilPublico(artesaoService.buscarPorId(req.params.id)))));
router.post('/', validate(schemas.criar), asyncHandler(async (req, res) => {
  const artesao = artesaoService.criar(req.body);
  res.status(201).location(`/api/artesaos/${artesao.id}`).json(artesao);
}));
// PUT/DELETE: só o próprio artesão ou um administrador.
router.put('/:id', validate(schemas.atualizar), exigirDonoArtesaoOuAdm, asyncHandler(async (req, res) => res.json(artesaoService.atualizar(req.params.id, req.body))));
router.delete('/:id', validate(schemas.porId), exigirDonoArtesaoOuAdm, asyncHandler(async (req, res) => {
  artesaoService.deletar(req.params.id);
  res.status(204).send();
}));

export default router;
