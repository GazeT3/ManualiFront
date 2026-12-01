// Rotas /api/v1 — contrato usado pelo ManualiFront (nomes de campos em português
// "verboso", preços em centavos, JWT, carrinho/checkout).
import express from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { enviarLista } from '../utils/paginacao.js';
import { assinarToken, lerJwt } from '../utils/jwt.js';
import { BadRequestError } from '../utils/errors.js';
import {
  productService, usuarioService, artesaoService, admService, carrinhoService, pedidoService,
} from '../services.js';

const router = express.Router();

const IMG_PADRAO = 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80';

const CATEGORIAS = [
  { identificadorCategoria: 'cat-1', nomeCategoria: 'Cerâmica e Barro', slugCategoria: 'ceramica-barro', descricaoCategoria: 'Peças modeladas à mão e queimadas em forno tradicional por mestres ceramistas.' },
  { identificadorCategoria: 'cat-2', nomeCategoria: 'Renda Renascença', slugCategoria: 'renda-renascenca', descricaoCategoria: 'Tecedura minuciosa em lacê e linhas de algodão feitas em agulhas de ponta fina.' },
  { identificadorCategoria: 'cat-3', nomeCategoria: 'Talhas de Madeira', slugCategoria: 'talhas-madeira', descricaoCategoria: 'Esculturas entalhadas em madeira maciça com inspiração na fauna e tradição sertaneja.' },
  { identificadorCategoria: 'cat-4', nomeCategoria: 'Palha & Fibras', slugCategoria: 'palha-fibras', descricaoCategoria: 'Trançados artesanais utilizando fibras nativas do sertão como o ouricuri e carnaúba.' },
  { identificadorCategoria: 'cat-5', nomeCategoria: 'Metal Trabalhado', slugCategoria: 'metal-trabalhado', descricaoCategoria: 'Luminárias e utilitários moldados em metal repuxado e cinzelado à mão.' },
];

const catByNome = new Map(CATEGORIAS.map((c) => [c.nomeCategoria.toLowerCase(), c]));

function categoriaFromNome(nome) {
  if (!nome) return CATEGORIAS[0];
  const n = String(nome).toLowerCase();
  return catByNome.get(n)
    || CATEGORIAS.find((c) => c.nomeCategoria.toLowerCase().includes(n))
    || { identificadorCategoria: 'cat-geral', nomeCategoria: nome, slugCategoria: n.replace(/\s+/g, '-'), descricaoCategoria: '' };
}

function produtoToFrontend(p, artesaoInfo) {
  const cat = categoriaFromNome(p.categoria);
  const fotos = Array.isArray(p.fotos) ? p.fotos : [];
  return {
    identificadorProduto: p.id,
    tituloProduto: p.nome,
    identificadorArtesao: p.artesaoId || artesaoInfo?.id || 'artesao-1',
    nomeArtesao: artesaoInfo?.username || artesaoInfo?.nomeCompleto || 'Artesão Manuali',
    nomeAtelie: artesaoInfo?.nomeAtelie || artesaoInfo?.username || 'Ateliê Manuali',
    identificadorCategoria: cat.identificadorCategoria,
    nomeCategoria: cat.nomeCategoria,
    precoEmCentavos: Math.round(Number(p.preco) * 100),
    estoqueDisponivel: Number(p.estoque ?? 0),
    urlImagem: fotos[0] || IMG_PADRAO,
    descricaoCompleta: p.descricao || '',
    estatutoAtivo: p.ativo !== false,
    notaAvaliacaoMedia: 5.0,
    totalAvaliacoes: 0,
    statusPublicacao: p.ativo === false ? 'pausado' : 'ativo',
    historiaPeca: p.historia || '',
    urlImagensGaleria: fotos.length ? fotos : undefined,
  };
}

function produtoToManualiFront(p) {
  return {
    id: p.id, nome: p.nome, preco: Number(p.preco), estoque: Number(p.estoque ?? 0), ativo: p.ativo !== false,
    categoria: p.categoria || '', fotos: Array.isArray(p.fotos) ? p.fotos : [], descricao: p.descricao || '',
    historia: p.historia || '', artesaoId: p.artesaoId, mediaAvaliacoes: 5, totalAvaliacoes: 0,
  };
}

function produtoToManualiFrontDestaque(p) {
  const fotos = Array.isArray(p.fotos) ? p.fotos : [];
  return {
    id: p.id, nome: p.nome, preco: Number(p.preco), imagem: fotos[0] || '', categoria: p.categoria || '',
    estoque: Number(p.estoque ?? 0), mediaAvaliacoes: 5, totalAvaliacoes: 0, artesaoId: p.artesaoId,
  };
}

function perfilFromUser(user, papel, extras = {}) {
  return {
    identificadorUsuario: user.id,
    nomeCompleto: user.username || user.nomeCompleto || 'Usuário',
    enderecoEmail: user.email,
    papelUsuario: papel,
    identificadorArtesao: extras.identificadorArtesao,
    nomeAtelie: extras.nomeAtelie,
    documentoCpfCnpj: extras.documentoCpfCnpj,
    biografiaAtelie: extras.biografiaAtelie,
    statusCuradoria: extras.statusCuradoria || 'aprovado',
    tokenAcessoJwt: extras.token || '',
  };
}

const resolverArtesaoInfo = (produto) => {
  const a = produto?.artesao;
  return a ? { id: a.id, username: a.username, nomeAtelie: a.username, biografiaAtelie: a.bio } : null;
};

// ---------------------------------------------------------------- Auth
router.post('/auth/login', asyncHandler(async (req, res) => {
  const { enderecoEmail, senhaAcesso, papelDesejado } = req.body || {};
  const email = String(enderecoEmail || '').toLowerCase();
  const senha = String(senhaAcesso || '');
  const papel = papelDesejado === 'ARTESAO' ? 'ARTESAO' : papelDesejado === 'ADMIN' ? 'ADMIN' : 'CONSUMIDOR';

  let user = null;
  let extras = {};
  if (papel === 'ARTESAO') {
    const found = artesaoService.buscarPorEmail(email);
    const authed = found && artesaoService.autenticar(found.username, senha);
    if (authed) {
      user = authed;
      extras = { identificadorArtesao: authed.id, nomeAtelie: authed.username, documentoCpfCnpj: authed.cpf, biografiaAtelie: authed.bio, statusCuradoria: authed.statusCuradoria };
    }
  } else if (papel === 'ADMIN') {
    const adm = admService.buscarPorEmailCompleto(email);
    if (adm && senha && adm.password === senha) user = { id: adm.idAdm, username: adm.username, email: adm.email };
  } else {
    const found = usuarioService.listar().find((u) => u.email.toLowerCase() === email);
    const authed = found && usuarioService.autenticar(found.username, senha);
    if (authed) user = authed;
  }

  if (!user) return res.status(401).json({ erro: 'Credenciais inválidas.' });
  const token = assinarToken({ sub: user.id, email: user.email, papel, username: user.username, identificadorArtesao: extras.identificadorArtesao });
  res.json(perfilFromUser(user, papel, { ...extras, token }));
}));

router.post('/auth/register/artesao', validate({
  body: {
    nomeCompleto: { type: 'string', required: true, min: 1 },
    enderecoEmail: { type: 'email', required: true },
    senhaAcesso: { type: 'string', required: true, min: 6 },
    documentoCpfCnpj: { type: 'cpfCnpj', required: true },
  },
}), asyncHandler(async (req, res) => {
  const { nomeCompleto, enderecoEmail, senhaAcesso, documentoCpfCnpj, nomeAtelie, biografiaAtelie } = req.body || {};
  const created = artesaoService.criar({
    username: nomeAtelie || nomeCompleto, password: senhaAcesso, email: enderecoEmail,
    cep: '00000-000', cpf: documentoCpfCnpj || '00000000000', bio: biografiaAtelie,
  });
  const token = assinarToken({ sub: created.id, email: created.email, papel: 'ARTESAO', username: created.username, identificadorArtesao: created.id });
  res.status(201).json(perfilFromUser(created, 'ARTESAO', {
    identificadorArtesao: created.id, nomeAtelie: nomeAtelie || created.username, documentoCpfCnpj: created.cpf,
    biografiaAtelie: created.bio, statusCuradoria: created.statusCuradoria, token,
  }));
}));

router.post('/auth/register/consumidor', validate({
  body: {
    nomeCompleto: { type: 'string', required: true, min: 1 },
    enderecoEmail: { type: 'email', required: true },
    senhaAcesso: { type: 'string', required: true, min: 6 },
  },
}), asyncHandler(async (req, res) => {
  const { nomeCompleto, enderecoEmail, senhaAcesso } = req.body || {};
  const created = usuarioService.criar({ username: nomeCompleto, password: senhaAcesso, email: enderecoEmail, cep: '00000-000' });
  const token = assinarToken({ sub: created.id, email: created.email, papel: 'CONSUMIDOR', username: created.username });
  res.status(201).json(perfilFromUser(created, 'CONSUMIDOR', { token }));
}));

router.get('/auth/me', asyncHandler(async (req, res) => {
  const auth = lerJwt(req);
  if (!auth) return res.status(401).json({ erro: 'Não autenticado.' });
  const papel = auth.papel || 'CONSUMIDOR';
  let user = null;
  let extras = {};
  try {
    if (papel === 'ARTESAO') {
      user = artesaoService.buscarPorId(auth.sub);
      extras = { identificadorArtesao: user.id, nomeAtelie: user.username, documentoCpfCnpj: user.cpf, biografiaAtelie: user.bio, statusCuradoria: user.statusCuradoria };
    } else if (papel === 'ADMIN') {
      user = admService.buscarPorId(auth.sub);
      user = { id: user.idAdm, username: user.username, email: user.email };
    } else {
      user = usuarioService.buscarPorId(auth.sub);
    }
  } catch {
    user = { id: auth.sub, username: auth.username || 'Usuário', email: auth.email };
  }
  res.json(perfilFromUser(user, papel, extras));
}));

router.post('/auth/logout', (_req, res) => res.status(204).send());

// ---------------------------------------------------------------- Categorias
router.get('/categorias', (_req, res) => res.json(CATEGORIAS));

// ---------------------------------------------------------------- Recomendações
router.get('/recomendacoes/destaque', asyncHandler(async (req, res) => {
  const limite = Math.max(1, Math.min(50, Number(req.query.limite) || 8));
  const { itens } = productService.buscar({ ativo: true, limite });
  res.json({ data: itens.map((p) => ({ produto: produtoToManualiFrontDestaque(p) })) });
}));

router.get('/produtos/:id/recomendacoes', asyncHandler(async (req, res) => {
  const limite = Math.max(1, Math.min(50, Number(req.query.limite) || 4));
  let atual = null;
  try { atual = productService.buscarPorId(req.params.id); } catch { /* produto inexistente: segue sem base */ }
  let produtos = productService.listar().filter((p) => p.ativo !== false && (!atual || p.id !== atual.id));
  if (atual?.categoria) {
    produtos = [...produtos.filter((p) => p.categoria === atual.categoria), ...produtos.filter((p) => p.categoria !== atual.categoria)];
  }
  res.json({ data: produtos.slice(0, limite).map((p) => ({ produto: produtoToManualiFrontDestaque(p) })) });
}));

// ---------------------------------------------------------------- Produtos (contrato verboso)
router.get('/produtos', asyncHandler(async (req, res) => {
  const { categoria, busca, artesaoId, incluirInativos, pagina, limite } = req.query;
  const cat = categoria && categoria !== 'todos' ? CATEGORIAS.find((c) => c.identificadorCategoria === categoria) : null;
  const resultado = productService.buscar({
    termo: busca, categoria: cat?.nomeCategoria, artesaoId,
    ativo: !incluirInativos || incluirInativos === 'false' ? true : undefined, pagina, limite,
  });
  enviarLista(res, resultado, (p) => produtoToFrontend(p, resolverArtesaoInfo(p)));
}));

router.get('/produtos/:id', asyncHandler(async (req, res) => {
  const p = productService.buscarPorId(req.params.id);
  res.json({ data: produtoToManualiFront(p), ...produtoToFrontend(p, resolverArtesaoInfo(p)) });
}));

function fotosDoCorpo(body, fallback = []) {
  if (body.urlImagensGaleria?.length) return body.urlImagensGaleria;
  if (body.fotos?.length) return body.fotos;
  if (body.urlImagem) return [body.urlImagem];
  if (body.imagem) return [body.imagem];
  if (body.url) return [body.url];
  return fallback;
}

router.post('/produtos', asyncHandler(async (req, res) => {
  const auth = lerJwt(req);
  const body = req.body || {};
  const nome = body.tituloProduto || body.nome;
  if (!nome || !String(nome).trim()) throw new BadRequestError('tituloProduto é obrigatório.');
  const cat = CATEGORIAS.find((c) => c.identificadorCategoria === body.identificadorCategoria);
  const created = productService.criar({
    nome,
    descricao: body.descricaoCompleta ?? body.descricao,
    preco: body.precoEmCentavos != null ? Number(body.precoEmCentavos) / 100 : Number(body.preco || 0),
    estoque: Number(body.estoqueDisponivel ?? body.estoque ?? 0),
    ativo: (body.statusPublicacao ?? (body.ativo === false ? 'pausado' : 'ativo')) === 'ativo',
    categoria: cat?.nomeCategoria || body.categoria || 'Cerâmica e Barro',
    fotos: fotosDoCorpo(body),
    historia: body.historiaPeca ?? body.historia,
    // Artesão logado: o produto é sempre dele. Outros papéis informam o id no corpo.
    artesaoId: auth?.papel === 'ARTESAO' ? (auth.identificadorArtesao || auth.sub) : (body.identificadorArtesao || body.artesaoId),
  });
  res.status(201).json(produtoToFrontend(created, resolverArtesaoInfo(created)));
}));

router.put('/produtos/:id', asyncHandler(async (req, res) => {
  const body = req.body || {};
  const cat = CATEGORIAS.find((c) => c.identificadorCategoria === body.identificadorCategoria);
  const current = productService.buscarPorId(req.params.id);
  const updated = productService.atualizar(req.params.id, {
    nome: body.tituloProduto ?? body.nome ?? current.nome,
    descricao: body.descricaoCompleta ?? body.descricao ?? current.descricao,
    preco: body.precoEmCentavos != null ? Number(body.precoEmCentavos) / 100 : (body.preco != null ? Number(body.preco) : current.preco),
    estoque: body.estoqueDisponivel != null ? Number(body.estoqueDisponivel) : (body.estoque != null ? Number(body.estoque) : current.estoque),
    ativo: body.statusPublicacao ? body.statusPublicacao === 'ativo' : (body.ativo != null ? !!body.ativo : current.ativo),
    categoria: cat?.nomeCategoria || body.categoria || current.categoria,
    fotos: fotosDoCorpo(body, current.fotos),
    historia: body.historiaPeca ?? body.historia ?? current.historia,
    artesaoId: body.artesaoId || current.artesaoId,
  });
  res.json(produtoToFrontend(updated, resolverArtesaoInfo(updated)));
}));

router.patch('/produtos/:id/estoque', asyncHandler(async (req, res) => {
  const current = productService.buscarPorId(req.params.id);
  const updated = productService.atualizar(req.params.id, { ...current, estoque: Number(req.body?.estoqueDisponivel ?? current.estoque) });
  res.json(produtoToFrontend(updated, resolverArtesaoInfo(updated)));
}));

router.delete('/produtos/:id', asyncHandler(async (req, res) => {
  productService.deletar(req.params.id);
  res.status(204).send();
}));

// ---------------------------------------------------------------- Produtos (contrato enxuto, usado pelo ManualiFront)
router.get('/products', asyncHandler(async (req, res) => {
  const { categoria, busca, nome, artesaoId, incluirInativos, ativo, pagina, limite } = req.query;
  const cat = categoria && categoria !== 'todos' ? CATEGORIAS.find((c) => c.identificadorCategoria === categoria) : null;
  const resultado = productService.buscar({
    termo: busca || nome,
    categoria: categoria && categoria !== 'todos' ? (cat?.nomeCategoria || categoria) : undefined,
    artesaoId,
    ativo: ativo === 'true' ? true : ativo === 'false' ? false : (incluirInativos === 'true' ? undefined : true),
    pagina, limite,
  });
  enviarLista(res, resultado, produtoToManualiFront);
}));

router.get('/products/search', asyncHandler(async (req, res) => {
  const { nome, categoria, ativo, pagina, limite } = req.query;
  const resultado = productService.buscar({ nome, categoria, ativo: String(ativo) !== 'false', pagina, limite });
  enviarLista(res, resultado, produtoToManualiFront);
}));

router.get('/products/:id', asyncHandler(async (req, res) => res.json(produtoToManualiFront(productService.buscarPorId(req.params.id)))));

// ---------------------------------------------------------------- Carrinho
function montarCarrinhoFrontend(usuarioId) {
  const { itens } = carrinhoService.listarItens(usuarioId);
  const validos = (itens || []).filter((i) => !i.produtoNaoEncontrado);
  const produtos = productService.buscarPorIds(validos.map((i) => i.idProduto));
  const itensCarrinho = validos.map((i) => {
    const p = produtos.get(i.idProduto);
    const produto = p
      ? produtoToFrontend(p, resolverArtesaoInfo(p))
      : {
        identificadorProduto: i.idProduto, tituloProduto: i.nome || 'Produto', identificadorArtesao: '', nomeArtesao: '', nomeAtelie: '',
        identificadorCategoria: 'cat-1', nomeCategoria: '', precoEmCentavos: Math.round(Number(i.preco || 0) * 100), estoqueDisponivel: 0,
        urlImagem: i.imagem || '', descricaoCompleta: '', estatutoAtivo: true, notaAvaliacaoMedia: 5, totalAvaliacoes: 0,
      };
    return {
      identificadorItemCarrinho: `${usuarioId}:${i.idProduto}`,
      produtoItem: produto,
      quantidadeSolicitada: Number(i.quantidade || 0),
      subtotalEmCentavos: Math.round(Number(i.subtotal ?? 0) * 100),
    };
  });
  return {
    itensCarrinho,
    valorTotalEmCentavos: itensCarrinho.reduce((a, i) => a + i.subtotalEmCentavos, 0),
    quantidadeTotalItens: itensCarrinho.reduce((a, i) => a + i.quantidadeSolicitada, 0),
  };
}

// Identifica o usuário pelo JWT, senão pelo header x-usuario-id / query usuarioId, senão "anon".
const reqUsuarioId = (req) => lerJwt(req)?.sub || req.header('x-usuario-id') || req.query.usuarioId || 'anon';
const idProdutoDoItem = (itemId) => (String(itemId).includes(':') ? String(itemId).split(':').slice(1).join(':') : String(itemId));

router.get('/carrinho', asyncHandler(async (req, res) => res.json(montarCarrinhoFrontend(reqUsuarioId(req)))));

router.post('/carrinho/itens', asyncHandler(async (req, res) => {
  const usuarioId = reqUsuarioId(req);
  const { identificadorProduto, quantidade } = req.body || {};
  carrinhoService.adicionarItem(usuarioId, identificadorProduto, Number(quantidade || 1));
  res.json(montarCarrinhoFrontend(usuarioId));
}));

router.patch('/carrinho/itens/:itemId', asyncHandler(async (req, res) => {
  const usuarioId = reqUsuarioId(req);
  const idProduto = idProdutoDoItem(req.params.itemId);
  const quantidade = Number(req.body?.quantidade ?? 0);
  if (quantidade <= 0) carrinhoService.removerItem(usuarioId, idProduto);
  else carrinhoService.atualizarItem(usuarioId, idProduto, quantidade);
  res.json(montarCarrinhoFrontend(usuarioId));
}));

router.delete('/carrinho/itens/:itemId', asyncHandler(async (req, res) => {
  const usuarioId = reqUsuarioId(req);
  carrinhoService.removerItem(usuarioId, idProdutoDoItem(req.params.itemId));
  res.json(montarCarrinhoFrontend(usuarioId));
}));

// ---------------------------------------------------------------- Pedidos / checkout
function pedidoToFrontend(p) {
  const statusMap = { pendente: 'aguardando_pagamento', aprovado: 'pago', preparado: 'preparando', enviado: 'enviado', entregue: 'entregue', cancelado: 'cancelado' };
  return {
    identificadorPedido: p.idPedido || p.id,
    identificadorComprador: p.usuarioId,
    nomeComprador: p.nomeComprador || 'Comprador',
    identificadorArtesao: p.artesaoId || '',
    nomeAtelie: p.nomeAtelie || 'Ateliê',
    itensPedido: (p.itens || []).map((i) => ({
      identificadorProduto: i.idProduto,
      tituloProduto: i.nome || 'Produto',
      quantidadeComprada: Number(i.quantidade || 0),
      precoUnitarioEmCentavos: Math.round(Number(i.precoUnitario || 0) * 100),
      urlImagem: i.imagem || '',
    })),
    valorTotalEmCentavos: Math.round(Number(p.total || 0) * 100),
    statusPedido: statusMap[p.status] || p.status || 'aguardando_pagamento',
    statusPagamento: p.status === 'pendente' ? 'pendente' : p.status === 'cancelado' ? 'recusado' : 'aprovado',
    metodoPagamento: 'pix',
    statusEntrega: p.status === 'entregue' ? 'entregue' : p.status === 'enviado' ? 'em_transito' : 'aguardando_envio',
    dataCriacaoIso: p.data ? new Date(p.data).toISOString() : new Date().toISOString(),
  };
}

router.post('/checkout', asyncHandler(async (req, res) => {
  const usuarioId = reqUsuarioId(req);
  const carrinho = carrinhoService.listarItens(usuarioId);
  if (!carrinho.itens?.length) return res.status(400).json({ erro: 'Carrinho vazio.' });
  const itens = carrinho.itens.filter((i) => !i.produtoNaoEncontrado).map((i) => ({ idProduto: i.idProduto, quantidade: i.quantidade }));
  const criado = pedidoService.criar({ itens, cep: '00000-000', usuarioId, endereco: 'Endereço não informado' });
  carrinhoService.limpar(usuarioId);
  const dto = pedidoToFrontend(criado);
  dto.nomeComprador = req.body?.nomeComprador || 'Comprador';
  res.status(201).json(dto);
}));

// A API original devolve todos os pedidos, sem filtrar pelo artesão.
router.get('/pedidos/artesao/:artesaoId', asyncHandler(async (_req, res) => res.json(pedidoService.listar({}).map(pedidoToFrontend))));

router.patch('/pedidos/:id/status', asyncHandler(async (req, res) => {
  const reverse = { aguardando_pagamento: 'pendente', pago: 'aprovado', preparando: 'preparado', enviado: 'enviado', entregue: 'entregue', cancelado: 'cancelado' };
  const status = reverse[req.body?.statusPedido] || req.body?.statusPedido;
  res.json(pedidoToFrontend(pedidoService.atualizarStatus(req.params.id, status)));
}));

export default router;
