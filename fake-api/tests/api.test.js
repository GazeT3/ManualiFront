import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { IDS } from '../src/seed.js';

let server; let base;
before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const call = async (method, path, { body, token, headers } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null };
};
const reset = () => call('POST', '/__reset');
const PROD1 = 'b0000000-0000-4000-8000-000000000001';
const INEXISTENTE = '00000000-0000-4000-8000-000000000000';

test('health e 404 padrão', async () => {
  assert.equal((await call('GET', '/health')).json.status, 'ok');
  const r = await call('GET', '/rota/que/nao/existe');
  assert.equal(r.status, 404);
  assert.deepEqual(r.json, { erro: 'Rota não encontrada.' });
});

test('produtos: listar, filtrar, paginar e buscar por id', async () => {
  await reset();
  const todos = await call('GET', '/api/products');
  assert.equal(todos.status, 200);
  assert.equal(todos.json.length, 11);
  const pag = await call('GET', '/api/products?limite=3&pagina=2');
  assert.equal(pag.json.length, 3);
  assert.equal(pag.headers.get('x-total-count'), '11');
  const cer = await call('GET', '/api/products?categoria=cerâmica');
  assert.ok(cer.json.every((p) => p.categoria.toLowerCase().includes('cerâmica')));
  const busca = await call('GET', '/api/products/search?nome=caneca');
  assert.equal(busca.json[0].id, PROD1);
  assert.equal((await call('GET', `/api/products/${PROD1}`)).json.artesao.username, 'Maria Artesã');
  const nf = await call('GET', `/api/products/${INEXISTENTE}`);
  assert.equal(nf.status, 404);
  assert.equal((await call('GET', '/api/products/abc')).status, 400);
});

test('produtos: criar valida corpo e devolve 201 + Location', async () => {
  const ruim = await call('POST', '/api/products', { body: { nome: '', preco: -1 } });
  assert.equal(ruim.status, 400);
  assert.equal(ruim.json.erro, 'Erro de validação.');
  assert.ok(ruim.json.details.length >= 2);
  const ok = await call('POST', '/api/products', { body: { nome: 'Prato', preco: 30, estoque: 2, categoria: 'Cerâmica e Barro', artesaoId: IDS.artesaoMaria } });
  assert.equal(ok.status, 201);
  assert.ok(ok.headers.get('location').endsWith(ok.json.id));
  const art = await call('POST', '/api/products', { body: { nome: 'X', preco: 1, estoque: 1, artesaoId: INEXISTENTE } });
  assert.equal(art.status, 404);
});

test('usuários: CRUD e conflito de duplicidade', async () => {
  await reset();
  const novo = { username: 'ana', password: 'segredo1', email: 'ana@x.com', cep: '50000-000' };
  const c = await call('POST', '/api/usuarios', { body: novo });
  assert.equal(c.status, 201);
  assert.equal(c.json.password, undefined);
  assert.equal((await call('POST', '/api/usuarios', { body: novo })).status, 409);
  assert.equal((await call('GET', '/api/usuarios/search?username=ANA')).json.id, c.json.id);
  const up = await call('PUT', `/api/usuarios/${c.json.id}`, { body: { username: 'ana2', email: 'ana@x.com', cep: '50000-000' } });
  assert.equal(up.json.username, 'ana2');
  assert.equal((await call('DELETE', `/api/usuarios/${c.json.id}`)).status, 204);
  assert.equal((await call('GET', `/api/usuarios/${c.json.id}`)).status, 404);
});

test('auth: login opaco, credenciais inválidas e logout', async () => {
  const ok = await call('POST', '/api/auth/login', { body: { username: 'João Consumidor', password: '123456' } });
  assert.equal(ok.status, 200);
  assert.match(ok.json.token, /^token_comprador_/);
  assert.equal(ok.json.usuario.papel, 'comprador');
  assert.equal((await call('POST', '/api/auth/login', { body: { username: 'João Consumidor', password: 'errada' } })).status, 400);
  assert.equal((await call('POST', '/api/auth/login', { body: { username: 'x', password: 'y', tipo: 'foo' } })).status, 400);
  assert.equal((await call('POST', '/api/auth/logout', { token: ok.json.token })).json.mensagem, 'Logout realizado com sucesso.');
});

test('artesãos: perfil público, PUT protegido por dono/adm', async () => {
  await reset();
  const lista = await call('GET', '/api/artesaos');
  assert.ok(lista.json.every((a) => a.cpf === undefined && a.email === undefined));
  const corpo = { username: 'Maria Artesã', email: 'artesao@manuali.dev', cep: '12530-000', cpf: '111.444.777-35', bio: 'nova bio' };
  // sem token -> 401; token de outro artesão -> 403; o próprio artesão ou um adm -> 200
  assert.equal((await call('PUT', `/api/artesaos/${IDS.artesaoMaria}`, { body: corpo })).status, 401);
  const outro = (await call('POST', '/api/auth/login', { body: { username: 'Ateliê Renda de Olinda', password: '123456', tipo: 'artesao' } })).json.token;
  assert.equal((await call('PUT', `/api/artesaos/${IDS.artesaoMaria}`, { body: corpo, token: outro })).status, 403);
  const dono = (await call('POST', '/api/auth/login', { body: { username: 'Maria Artesã', password: '123456', tipo: 'artesao' } })).json.token;
  const up = await call('PUT', `/api/artesaos/${IDS.artesaoMaria}`, { body: corpo, token: dono });
  assert.equal(up.status, 200);
  assert.equal(up.json.bio, 'nova bio');
  assert.equal((await call('PUT', `/api/artesaos/${IDS.artesaoMaria}`, { body: { ...corpo, cpf: '123' }, token: dono })).status, 400);
  // CPF já usado por outro artesão -> 409
  assert.equal((await call('PUT', `/api/artesaos/${IDS.artesaoMaria}`, { body: { ...corpo, cpf: '529.982.247-25' }, token: dono })).status, 409);
  // JWT do /api/v1 também vale
  const jwtMaria = (await call('POST', '/api/v1/auth/login', { body: { enderecoEmail: 'artesao@manuali.dev', senhaAcesso: '123456', papelDesejado: 'ARTESAO' } })).json.tokenAcessoJwt;
  assert.equal((await call('PUT', `/api/artesaos/${IDS.artesaoMaria}`, { body: corpo, token: jwtMaria })).status, 200);
  // Maria tem produtos -> excluir dá 409, mesmo sendo adm
  const adm = (await call('POST', '/api/auth/login', { body: { username: 'Administrador', password: '123456', tipo: 'adm' } })).json.token;
  assert.equal((await call('DELETE', `/api/artesaos/${IDS.artesaoMaria}`, { token: adm })).status, 409);
});

test('adms: cadastro bloqueado', async () => {
  const r = await call('POST', '/api/adms', { body: {} });
  assert.equal(r.status, 403);
  assert.equal((await call('GET', '/api/adms')).json[0].email, 'adm@manuali.dev');
});

test('carrinho e pedido: reserva, estoque insuficiente e devolução ao excluir', async () => {
  await reset();
  const u = IDS.consumidor;
  assert.equal((await call('GET', '/api/carrinho')).status, 400);
  const add = await call('POST', `/api/carrinho/itens?usuarioId=${u}`, { body: { idProduto: PROD1, quantidade: 2 } });
  assert.equal(add.json.itens[0].quantidade, 2);
  const itens = await call('GET', `/api/carrinho/itens?usuarioId=${u}`);
  assert.equal(itens.json.total, 91.8);
  assert.equal((await call('POST', `/api/carrinho/itens?usuarioId=${u}`, { body: { idProduto: PROD1, quantidade: 99 } })).status, 400);

  const ped = await call('POST', '/api/pedidos', { body: { itens: [{ idProduto: PROD1, quantidade: 3 }], cep: '50000-000', usuarioId: u } });
  assert.equal(ped.status, 201);
  assert.equal(ped.json.status, 'pendente');
  assert.equal((await call('GET', `/api/products/${PROD1}`)).json.estoque, 7);
  const sem = await call('POST', '/api/pedidos', { body: { itens: [{ idProduto: PROD1, quantidade: 8 }], cep: '50000-000' } });
  assert.equal(sem.status, 409);
  assert.equal((await call('GET', `/api/products/${PROD1}`)).json.estoque, 7);

  const st = await call('PATCH', `/api/pedidos/${ped.json.idPedido}/status`, { body: { status: 'entregue' } });
  assert.equal(st.json.concluido, true);
  assert.equal((await call('PATCH', `/api/pedidos/${ped.json.idPedido}/status`, { body: { status: 'xyz' } })).status, 400);

  const ped2 = await call('POST', '/api/pedidos', { body: { itens: [{ idProduto: PROD1, quantidade: 2 }], cep: '50000-000' } });
  await call('DELETE', `/api/pedidos/${ped2.json.idPedido}`);
  assert.equal((await call('GET', `/api/products/${PROD1}`)).json.estoque, 7);
  assert.equal((await call('GET', `/api/pedidos?usuarioId=${u}`)).json.length, 1);
});

test('avaliações: criar, duplicada, média e mais-avaliados', async () => {
  await reset();
  const u = IDS.consumidor;
  const a = await call('POST', `/api/avaliacoes?usuarioId=${u}`, { body: { produtoId: PROD1, nota: 4, comentario: 'Lindo' } });
  assert.equal(a.status, 201);
  assert.equal((await call('POST', `/api/avaliacoes?usuarioId=${u}`, { body: { produtoId: PROD1, nota: 5 } })).status, 400);
  assert.deepEqual((await call('GET', `/api/avaliacoes/media/${PROD1}`)).json, { media: 4, total: 1 });
  assert.equal((await call('GET', '/api/recomendacoes/mais-avaliados')).json[0].id, PROD1);
  assert.equal((await call('POST', `/api/avaliacoes?usuarioId=x`, { body: { produtoId: PROD1, nota: 9 } })).status, 400);
});

test('recomendações: relacionados, destaque e IA (fallback local)', async () => {
  const rel = await call('GET', `/api/recomendacoes/relacionados/${PROD1}?limite=2`);
  assert.equal(rel.json.length, 2);
  assert.ok(rel.json.every((p) => p.categoria === 'Cerâmica e Barro'));
  assert.ok((await call('GET', '/api/recomendacoes/destaque')).json.every((p) => p.ativo && p.estoque > 0));
  const ia = await call('GET', '/api/recomendacoes/ia/produto/P01?limite=3');
  assert.equal(ia.json.modelo, 'fallback-local');
  assert.equal(ia.json.recomendacoes.length, 3);
  const p99 = await call('GET', '/api/recomendacoes/ia/produto/P99');
  assert.equal(p99.status, 404);
  assert.equal(p99.json.erro, 'Produto com Id P99 não foi encontrado.');
  const busca = await call('POST', '/api/recomendacoes/ia/busca', { body: { consulta: 'arroz' } });
  assert.ok(busca.json.recomendacoes.length >= 1);
});

test('distribuído (simulado): health e relatórios', async () => {
  const h = await call('GET', '/api/recomendacoes/distribuido/health');
  assert.equal(h.json.servico.status, 'ok');
  const seq = await call('POST', '/api/recomendacoes/distribuido/relatorio/sequencial', { body: {} });
  assert.equal(seq.json.modo, 'sequencial');
  assert.equal(seq.json.fonteSolicitada, 'banco');
  const par = await call('POST', '/api/recomendacoes/distribuido/relatorio/paralelo', { body: { fonte: 'catalogo', fatorExpansao: 10, incluirItens: true } });
  assert.match(par.json.modoExecutado, /paralelo|sequencial/);
  assert.equal(par.json.totalProdutos, 230); // 23 ativos x 10 lotes
  assert.ok(Array.isArray(par.json.relatorio));
});

test('admin: métricas', async () => {
  await reset();
  const g = (await call('GET', '/api/admin/metricas/geral')).json;
  assert.equal(g.totalProdutos, 11);
  assert.equal(g['totalArtesãos'], 2);
  assert.equal((await call('GET', '/api/admin/metricas/produtos')).json.produtosInativos, 1);
});

test('v1: login JWT, /me, categorias e vitrine', async () => {
  await reset();
  const bad = await call('POST', '/api/v1/auth/login', { body: { enderecoEmail: 'consumidor@manuali.dev', senhaAcesso: 'x' } });
  assert.equal(bad.status, 401);
  const login = await call('POST', '/api/v1/auth/login', { body: { enderecoEmail: 'consumidor@manuali.dev', senhaAcesso: '123456', papelDesejado: 'CONSUMIDOR' } });
  assert.equal(login.status, 200);
  assert.equal(login.json.papelUsuario, 'CONSUMIDOR');
  assert.equal(login.json.tokenAcessoJwt.split('.').length, 3);
  const me = await call('GET', '/api/v1/auth/me', { token: login.json.tokenAcessoJwt });
  assert.equal(me.json.enderecoEmail, 'consumidor@manuali.dev');
  assert.equal((await call('GET', '/api/v1/auth/me')).status, 401);
  assert.equal((await call('GET', '/api/v1/categorias')).json.length, 5);

  const prods = await call('GET', '/api/v1/produtos?categoria=cat-2');
  assert.ok(prods.json.length >= 1);
  assert.ok(prods.json.every((p) => p.nomeCategoria === 'Renda Renascença' && p.precoEmCentavos > 0));
  const det = await call('GET', `/api/v1/produtos/${PROD1}`);
  assert.equal(det.json.tituloProduto, 'Caneca artesanal');
  assert.equal(det.json.data.id, PROD1);
  assert.ok((await call('GET', '/api/v1/recomendacoes/destaque?limite=3')).json.data.length === 3);
  const enx = await call('GET', '/api/v1/products?limite=2');
  assert.equal(enx.json.length, 2);
  assert.equal(enx.headers.get('x-total-count'), '10');
});

test('v1: artesão cria produto, carrinho e checkout', async () => {
  await reset();
  const reg = await call('POST', '/api/v1/auth/register/artesao', { body: { nomeCompleto: 'Zé', enderecoEmail: 'ze@x.com', senhaAcesso: '123456', documentoCpfCnpj: '390.533.447-05', nomeAtelie: 'Ateliê do Zé' } });
  assert.equal(reg.status, 201);
  assert.equal(reg.json.statusCuradoria, 'pendente');
  const tk = reg.json.tokenAcessoJwt;
  const prod = await call('POST', '/api/v1/produtos', { token: tk, body: { tituloProduto: 'Pote', precoEmCentavos: 5990, estoqueDisponivel: 4, identificadorCategoria: 'cat-4', descricaoCompleta: 'x', urlImagem: 'http://img/1.png' } });
  assert.equal(prod.status, 201);
  assert.equal(prod.json.identificadorArtesao, reg.json.identificadorArtesao);
  assert.equal(prod.json.precoEmCentavos, 5990);

  const cons = await call('POST', '/api/v1/auth/register/consumidor', { body: { nomeCompleto: 'Carla', enderecoEmail: 'carla@x.com', senhaAcesso: '123456' } });
  const ct = cons.json.tokenAcessoJwt;
  assert.equal((await call('POST', '/api/v1/checkout', { token: ct })).status, 400);
  const car = await call('POST', '/api/v1/carrinho/itens', { token: ct, body: { identificadorProduto: prod.json.identificadorProduto, quantidade: 2 } });
  assert.equal(car.json.valorTotalEmCentavos, 11980);
  assert.equal(car.json.quantidadeTotalItens, 2);
  const itemId = car.json.itensCarrinho[0].identificadorItemCarrinho;
  const pat = await call('PATCH', `/api/v1/carrinho/itens/${encodeURIComponent(itemId)}`, { token: ct, body: { quantidade: 3 } });
  assert.equal(pat.json.quantidadeTotalItens, 3);
  const chk = await call('POST', '/api/v1/checkout', { token: ct, body: { nomeComprador: 'Carla' } });
  assert.equal(chk.status, 201);
  assert.equal(chk.json.statusPedido, 'aguardando_pagamento');
  assert.equal(chk.json.valorTotalEmCentavos, 17970);
  assert.equal((await call('GET', '/api/v1/carrinho', { token: ct })).json.itensCarrinho.length, 0);
  const pg = await call('PATCH', `/api/v1/pedidos/${chk.json.identificadorPedido}/status`, { body: { statusPedido: 'pago' } });
  assert.equal(pg.json.statusPedido, 'pago');
  assert.equal((await call('GET', `/api/v1/produtos/${prod.json.identificadorProduto}`)).json.estoqueDisponivel, 1);
});
