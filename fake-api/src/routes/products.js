import express from 'express';
import { productService } from '../services.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { enviarLista, lerBooleano } from '../utils/paginacao.js';

const router = express.Router();

const corpo = (ativoObrigatorio) => ({
  nome: { type: 'string', required: true, min: 1, max: 100 },
  descricao: { type: 'string', required: false, max: 500 },
  preco: { type: 'positiveNumber', required: true },
  estoque: { type: 'nonNegativeInteger', required: true },
  ativo: { type: 'boolean', required: ativoObrigatorio },
  categoria: { type: 'string', required: false, max: 100 },
  fotos: { type: 'array', required: false },
  historia: { type: 'string', required: false, max: 2000 },
  artesaoId: { type: 'uuid', required: false },
});

const schemas = {
  listar: {
    query: {
      categoria: { type: 'string', required: false, max: 100 },
      ativo: { type: 'string', required: false, max: 5 },
      pagina: { type: 'positiveInteger', required: false },
      limite: { type: 'positiveInteger', required: false },
    },
  },
  buscarPorNome: {
    query: {
      nome: { type: 'string', required: false, max: 100 },
      pagina: { type: 'positiveInteger', required: false },
      limite: { type: 'positiveInteger', required: false },
    },
  },
  porId: { params: { id: { type: 'uuid', required: true } } },
  criar: { body: corpo(false) },
  atualizar: { params: { id: { type: 'uuid', required: true } }, body: corpo(true) },
};

router.get('/', validate(schemas.listar), asyncHandler(async (req, res) => {
  const { categoria, ativo, pagina, limite } = req.query;
  enviarLista(res, productService.buscar({ categoria, ativo: lerBooleano(ativo), pagina, limite }));
}));

router.get('/search', validate(schemas.buscarPorNome), asyncHandler(async (req, res) => {
  const { nome, pagina, limite } = req.query;
  enviarLista(res, productService.buscar({ nome, pagina, limite }));
}));

router.get('/:id', validate(schemas.porId), asyncHandler(async (req, res) => res.json(productService.buscarPorId(req.params.id))));

router.post('/', validate(schemas.criar), asyncHandler(async (req, res) => {
  const produto = productService.criar(req.body);
  res.status(201).location(`/api/products/${produto.id}`).json(produto);
}));

router.put('/:id', validate(schemas.atualizar), asyncHandler(async (req, res) => res.json(productService.atualizar(req.params.id, req.body))));

router.delete('/:id', validate(schemas.porId), asyncHandler(async (req, res) => {
  productService.deletar(req.params.id);
  res.status(204).send();
}));

export default router;
