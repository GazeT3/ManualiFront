// Regras de negócio da ManualiAPI reimplementadas sobre o store em memória.
// Mensagens de erro e status HTTP seguem a API original.
import { db } from './store.js';
import { novoId } from './seed.js';
import { NotFoundError, ConflictError, BadRequestError, UnauthorizedError } from './utils/errors.js';
import { agruparItens } from './utils/agruparItens.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIMITE_MAXIMO = 100;

const igual = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
const contem = (valor, termo) => String(valor ?? '').toLowerCase().includes(String(termo).toLowerCase());
const texto = (v) => (v === undefined || v === null ? undefined : String(v).trim() || undefined);
const textoOuVazio = (v) => (v && String(v).trim() ? String(v).trim() : '');
const inteiroPositivo = (v) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

function validarTexto(valor, campo) {
  if (!valor || !String(valor).trim()) throw new BadRequestError(`${campo} não pode estar vazio.`);
}

// ---------------------------------------------------------------- Usuários
const usuarioDto = (u) => ({ id: u.id, username: u.username, email: u.email, cep: u.cep });

function garantirUnicidadeUsuario(map, username, email, ignorarId = null) {
  for (const u of map.values()) {
    const id = u.id ?? u.idAdm;
    if (id === ignorarId) continue;
    if (igual(u.username, username)) throw new ConflictError(`O username '${username}' já está em uso.`);
    if (igual(u.email, email)) throw new ConflictError(`O e-mail '${email}' já está em uso.`);
  }
}

export const usuarioService = {
  criar(dto) {
    validarTexto(dto.password, 'Senha');
    validarTexto(dto.username, 'Username');
    validarTexto(dto.email, 'E-mail');
    garantirUnicidadeUsuario(db.usuarios, dto.username.trim(), dto.email.trim());
    const u = { id: novoId(), username: dto.username.trim(), password: dto.password, email: dto.email.trim(), cep: String(dto.cep || '').trim() };
    db.usuarios.set(u.id, u);
    return usuarioDto(u);
  },
  listar: () => [...db.usuarios.values()].map(usuarioDto),
  buscarPorId(id) {
    const u = db.usuarios.get(id);
    if (!u) throw new NotFoundError(`Usuário de Id ${id} não existe ou não foi localizado...`);
    return usuarioDto(u);
  },
  buscarPorUsername(username) {
    const u = [...db.usuarios.values()].find((x) => igual(x.username, username));
    if (!u) throw new NotFoundError(`Usuário de nome ${username} não existe ou não foi localizado...`);
    return usuarioDto(u);
  },
  autenticar(username, senha) {
    const u = [...db.usuarios.values()].find((x) => igual(x.username, username));
    return u && u.password === senha ? usuarioDto(u) : null;
  },
  atualizar(id, dto) {
    const u = db.usuarios.get(id);
    if (!u) throw new NotFoundError(`Usuário de Id ${id} não existe ou não foi localizado...`);
    validarTexto(dto.username, 'Username');
    validarTexto(dto.email, 'E-mail');
    validarTexto(dto.cep, 'CEP');
    garantirUnicidadeUsuario(db.usuarios, dto.username.trim(), dto.email.trim(), id);
    u.username = dto.username.trim();
    u.email = dto.email.trim();
    u.cep = dto.cep;
    if (dto.password && dto.password.trim()) u.password = dto.password;
    return usuarioDto(u);
  },
  deletar(id) {
    if (!db.usuarios.delete(id)) throw new NotFoundError(`Usuário de Id ${id} não existe ou não foi localizado...`);
  },
};

// ---------------------------------------------------------------- Administradores
const admDto = (a) => ({ idAdm: a.idAdm, username: a.username, email: a.email });

export const admService = {
  listar: () => [...db.adms.values()].map(admDto),
  buscarPorId(id) {
    const a = db.adms.get(id);
    if (!a) throw new NotFoundError(`Administrador com Id ${id} não foi encontrado.`);
    return admDto(a);
  },
  buscarPorUsername(username) {
    const a = [...db.adms.values()].find((x) => igual(x.username, username));
    if (!a) throw new NotFoundError(`Administrador '${username}' não foi encontrado.`);
    return admDto(a);
  },
  buscarPorEmailCompleto: (email) => [...db.adms.values()].find((x) => igual(x.email, email)) || null,
  autenticar(username, senha) {
    const a = [...db.adms.values()].find((x) => igual(x.username, username));
    return a && a.password === senha ? admDto(a) : null;
  },
  atualizar(id, dto) {
    const a = db.adms.get(id);
    if (!a) throw new NotFoundError(`Administrador com Id ${id} não foi encontrado.`);
    validarTexto(dto.username, 'Username');
    validarTexto(dto.email, 'E-mail');
    garantirUnicidadeUsuario(new Map([...db.adms].map(([k, v]) => [k, { ...v, id: v.idAdm }])), dto.username.trim(), dto.email.trim(), id);
    a.username = dto.username.trim();
    a.email = dto.email.trim();
    if (dto.password && dto.password.trim()) a.password = dto.password;
    return admDto(a);
  },
  deletar(id) {
    if (!db.adms.delete(id)) throw new NotFoundError(`Administrador com Id ${id} não foi encontrado.`);
  },
};

// ---------------------------------------------------------------- Artesãos
const artesaoDto = (a) => ({
  id: a.id, username: a.username, email: a.email, cep: a.cep, cpf: a.cpf,
  bio: a.bio || '', experiencia: a.experiencia || '', telefone: a.telefone || '',
  tecnica: a.tecnica || '', municipio: a.municipio || '', statusCuradoria: a.statusCuradoria,
});

// Perfil público: sem CPF, e-mail, CEP ou telefone.
export function paraPerfilPublico(dto) {
  return {
    id: dto.id, username: dto.username, bio: dto.bio || '', experiencia: dto.experiencia || '',
    tecnica: dto.tecnica || '', municipio: dto.municipio || '', statusCuradoria: dto.statusCuradoria,
  };
}

function garantirUnicidadeArtesao(username, email, cpf, ignorarId = null) {
  for (const a of db.artesaos.values()) {
    if (a.id === ignorarId) continue;
    if (igual(a.username, username)) throw new ConflictError(`O username '${username}' já está em uso.`);
  }
  for (const a of db.artesaos.values()) {
    if (a.id === ignorarId) continue;
    if (igual(a.email, email)) throw new ConflictError(`O e-mail '${email}' já está em uso.`);
  }
  for (const a of db.artesaos.values()) {
    if (a.id === ignorarId) continue;
    if (a.cpf === cpf) throw new ConflictError('Este CPF já está cadastrado.');
  }
}

export const artesaoService = {
  criar(dto) {
    validarTexto(dto.password, 'Senha');
    validarTexto(dto.username, 'Username');
    validarTexto(dto.email, 'E-mail');
    validarTexto(dto.cep, 'CEP');
    validarTexto(dto.cpf, 'CPF');
    const username = dto.username.trim();
    const email = dto.email.trim();
    const cpf = String(dto.cpf).replace(/\D/g, '');
    garantirUnicidadeArtesao(username, email, cpf);
    const a = {
      id: novoId(), username, email, password: dto.password, cep: dto.cep, cpf,
      bio: textoOuVazio(dto.bio), experiencia: textoOuVazio(dto.experiencia), telefone: textoOuVazio(dto.telefone),
      tecnica: '', municipio: '', statusCuradoria: 'pendente',
    };
    db.artesaos.set(a.id, a);
    return artesaoDto(a);
  },
  listar: () => [...db.artesaos.values()].map(artesaoDto),
  buscarPorId(id) {
    const a = UUID.test(String(id)) ? db.artesaos.get(id) : null;
    if (!a) throw new NotFoundError(`Artesão com Id ${id} não foi encontrado.`);
    return artesaoDto(a);
  },
  buscarPorUsername(username) {
    const a = [...db.artesaos.values()].find((x) => igual(x.username, String(username).trim()));
    if (!a) throw new NotFoundError(`Artesão '${username}' não foi encontrado.`);
    return artesaoDto(a);
  },
  buscarPorEmail(email) {
    const a = [...db.artesaos.values()].find((x) => igual(x.email, String(email).trim()));
    return a ? artesaoDto(a) : null;
  },
  autenticar(username, senha) {
    const a = [...db.artesaos.values()].find((x) => igual(x.username, String(username).trim()));
    return a && senha && a.password === senha ? artesaoDto(a) : null;
  },
  atualizar(id, dto) {
    const a = UUID.test(String(id)) ? db.artesaos.get(id) : null;
    if (!a) throw new NotFoundError(`Artesão com Id ${id} não foi encontrado.`);
    validarTexto(dto.username, 'Username');
    validarTexto(dto.email, 'E-mail');
    validarTexto(dto.cep, 'CEP');
    validarTexto(dto.cpf, 'CPF');
    const username = dto.username.trim();
    const email = dto.email.trim();
    const cpf = String(dto.cpf).replace(/\D/g, '');
    garantirUnicidadeArtesao(username, email, cpf, id);
    Object.assign(a, {
      username, email, cpf, cep: dto.cep,
      bio: textoOuVazio(dto.bio), experiencia: textoOuVazio(dto.experiencia), telefone: textoOuVazio(dto.telefone),
    });
    if (dto.password && dto.password.trim()) a.password = dto.password;
    return artesaoDto(a);
  },
  deletar(id) {
    const a = UUID.test(String(id)) ? db.artesaos.get(id) : null;
    if (!a) throw new NotFoundError(`Artesão com Id ${id} não foi encontrado.`);
    if ([...db.produtos.values()].some((p) => p.artesaoId === id)) {
      throw new ConflictError('O artesão possui produtos vinculados e não pode ser excluído.');
    }
    db.artesaos.delete(id);
  },
};

// ---------------------------------------------------------------- Auth (token opaco de /api/auth/login)
export const authService = {
  login({ username, password, tipo = 'usuario' }) {
    if (!username || !password) throw new BadRequestError('Username e senha são obrigatórios.');
    const handlers = {
      artesao: { service: artesaoService, papel: 'artesao' },
      adm: { service: admService, papel: 'adm' },
      usuario: { service: usuarioService, papel: 'comprador' },
    };
    const handler = handlers[tipo];
    if (!handler) throw new BadRequestError(`Tipo de login inválido: '${tipo}'.`);
    const usuario = handler.service.autenticar(username, password);
    if (!usuario) throw new BadRequestError('Credenciais inválidas.');
    const id = usuario.id ?? usuario.idAdm;
    const token = `token_${handler.papel}_${id}_${Date.now()}`;
    db.tokens.set(token, { id, papel: handler.papel, username: usuario.username });
    return { token, usuario: { id, username: usuario.username, email: usuario.email, papel: handler.papel } };
  },
  validarToken(token) {
    if (!token || !db.tokens.has(token)) throw new UnauthorizedError('Token inválido ou expirado.');
    return db.tokens.get(token);
  },
  logout(token) {
    db.tokens.delete(token);
  },
};

// ---------------------------------------------------------------- Produtos
function artesaoPublico(id) {
  const a = db.artesaos.get(id);
  return a ? { id: a.id, username: a.username, bio: a.bio || '' } : null;
}

function produtoDto(p) {
  return {
    id: p.id, nome: p.nome, descricao: p.descricao || '', preco: Number(p.preco), estoque: p.estoque,
    ativo: p.ativo, categoria: p.categoria || '', fotos: p.fotos || [], historia: p.historia || '',
    artesaoId: p.artesaoId, artesao: artesaoPublico(p.artesaoId),
  };
}

function garantirArtesao(artesaoId) {
  if (artesaoId) {
    if (!UUID.test(String(artesaoId)) || !db.artesaos.has(artesaoId)) {
      throw new NotFoundError(`Artesão com Id ${artesaoId} não foi encontrado.`);
    }
    return artesaoId;
  }
  let padrao = [...db.artesaos.values()].find((a) => a.email === 'artesao-padrao@teste.local');
  if (!padrao) {
    padrao = {
      id: novoId(), username: 'artesao-padrao', email: 'artesao-padrao@teste.local', password: '123456',
      cep: '00000-000', cpf: '00000000000', bio: '', experiencia: '', telefone: '', tecnica: '', municipio: '', statusCuradoria: 'aprovado',
    };
    db.artesaos.set(padrao.id, padrao);
  }
  return padrao.id;
}

function normalizarFotos(dto, atuais = []) {
  if (Array.isArray(dto.fotos) && dto.fotos.length) return dto.fotos.filter(Boolean);
  if (Array.isArray(dto.urlImagensGaleria) && dto.urlImagensGaleria.length) return dto.urlImagensGaleria.filter(Boolean);
  if (dto.urlImagem) return [dto.urlImagem];
  if (dto.imagem) return [dto.imagem];
  if (dto.url) return [dto.url];
  return atuais;
}

export const productService = {
  criar(dto) {
    if (dto.preco < 0) throw new BadRequestError('Preço deve ser maior que zero.');
    const artesaoId = garantirArtesao(dto.artesaoId);
    const p = {
      id: novoId(), nome: dto.nome, descricao: dto.descricao || null, preco: dto.preco, estoque: dto.estoque || 0,
      ativo: dto.ativo !== undefined ? dto.ativo : true, fotos: normalizarFotos(dto, []), historia: dto.historia || null,
      artesaoId, categoria: dto.categoria ? dto.categoria.trim() : 'sem categoria',
    };
    db.produtos.set(p.id, p);
    return produtoDto(p);
  },

  // Sem `limite` devolve tudo (contrato antigo); com `limite` pagina (máx. 100).
  buscar({ nome, termo, categoria, ativo, artesaoId, pagina, limite } = {}) {
    const f = {
      nome: texto(nome), termo: texto(termo), categoria: texto(categoria), artesaoId: texto(artesaoId),
      ativo: typeof ativo === 'boolean' ? ativo : undefined,
      take: inteiroPositivo(limite) ? Math.min(inteiroPositivo(limite), LIMITE_MAXIMO) : undefined,
    };
    f.pagina = f.take ? inteiroPositivo(pagina) || 1 : undefined;
    if (f.artesaoId && !UUID.test(f.artesaoId)) return { itens: [], total: 0, pagina: f.pagina, limite: f.take };

    const filtrados = [...db.produtos.values()].filter((p) => {
      if (f.ativo !== undefined && p.ativo !== f.ativo) return false;
      if (f.artesaoId && p.artesaoId !== f.artesaoId) return false;
      if (f.categoria && !contem(p.categoria, f.categoria)) return false;
      if (f.nome && !contem(p.nome, f.nome)) return false;
      if (f.termo && ![p.nome, p.descricao, p.categoria].some((v) => contem(v, f.termo))) return false;
      return true;
    });

    if (!f.take) return { itens: filtrados.map(produtoDto), total: filtrados.length };
    const inicio = (f.pagina - 1) * f.take;
    return { itens: filtrados.slice(inicio, inicio + f.take).map(produtoDto), total: filtrados.length, pagina: f.pagina, limite: f.take };
  },

  listar() {
    return this.buscar().itens;
  },

  buscarPorId(id) {
    const p = UUID.test(String(id)) ? db.produtos.get(id) : null;
    if (!p) throw new NotFoundError(`Produto com Id ${id} não foi encontrado...`);
    return produtoDto(p);
  },

  buscarPorIds(ids) {
    const mapa = new Map();
    for (const id of new Set((ids || []).map(String))) {
      const p = UUID.test(id) ? db.produtos.get(id) : null;
      if (p) mapa.set(id, produtoDto(p));
    }
    return mapa;
  },

  atualizar(id, dto) {
    const existente = db.produtos.get(id);
    if (!existente) throw new NotFoundError(`Produto com Id ${id} não foi encontrado...`);
    const artesaoId = dto.artesaoId ? garantirArtesao(dto.artesaoId) : existente.artesaoId;
    Object.assign(existente, {
      nome: dto.nome, descricao: dto.descricao || null, preco: dto.preco, estoque: dto.estoque, ativo: dto.ativo,
      fotos: normalizarFotos(dto, existente.fotos || []), historia: dto.historia || null, artesaoId,
      categoria: dto.categoria ? dto.categoria.trim() : 'sem categoria',
    });
    return produtoDto(existente);
  },

  deletar(id) {
    if (!db.produtos.delete(id)) throw new NotFoundError(`Produto com Id ${id} não foi encontrado...`);
  },

  // Tudo-ou-nada: valida todos os itens antes de baixar o estoque de qualquer um.
  reservarEstoque(itens) {
    const pedidos = agruparItens(itens);
    if (pedidos.some((p) => p.quantidade <= 0)) throw new BadRequestError('Quantidade deve ser maior que zero.');
    for (const { idProduto, quantidade } of pedidos) {
      const p = db.produtos.get(idProduto);
      if (!p) throw new NotFoundError(`Produto com Id ${idProduto} não foi encontrado...`);
      if (!p.ativo) throw new BadRequestError(`O produto '${p.nome}' está inativo.`);
      if (p.estoque < quantidade) throw new ConflictError(`Estoque insuficiente para '${p.nome}'. Disponível: ${p.estoque}.`);
    }
    return pedidos.map(({ idProduto, quantidade }) => {
      const p = db.produtos.get(idProduto);
      p.estoque -= quantidade;
      return { idProduto, quantidade, precoUnitario: Number(p.preco) };
    });
  },

  devolverEstoque(itens) {
    for (const { idProduto, quantidade } of itens || []) {
      const p = db.produtos.get(idProduto);
      if (p) p.estoque += quantidade;
    }
  },
};

// ---------------------------------------------------------------- Carrinho
function carrinhoDe(usuarioId) {
  let c = db.carrinhos.get(usuarioId);
  if (!c) {
    c = { id: novoId(), usuarioId, itens: new Map(), atualizadoEm: new Date() };
    db.carrinhos.set(usuarioId, c);
  }
  return c;
}

const carrinhoDto = (c) => ({
  id: c.id,
  usuarioId: c.usuarioId,
  itens: [...c.itens.entries()].map(([idProduto, quantidade]) => ({ idProduto, quantidade })),
  atualizadoEm: c.atualizadoEm.toISOString(),
});

function validarDisponibilidade(p, quantidade) {
  if (!p.ativo) throw new BadRequestError(`O produto '${p.nome}' está inativo.`);
  if (p.estoque < quantidade) throw new BadRequestError(`Estoque insuficiente para '${p.nome}'. Disponível: ${p.estoque}.`);
}

export const carrinhoService = {
  obterOuCriar: (usuarioId) => carrinhoDto(carrinhoDe(usuarioId)),

  listarItens(usuarioId) {
    const c = carrinhoDe(usuarioId);
    if (c.itens.size === 0) return { itens: [], total: 0 };
    const produtos = productService.buscarPorIds([...c.itens.keys()]);
    const itens = [...c.itens.entries()].map(([idProduto, quantidade]) => {
      const p = produtos.get(idProduto);
      if (!p) return { idProduto, quantidade, produtoNaoEncontrado: true };
      return {
        idProduto, quantidade, nome: p.nome, preco: p.preco,
        imagem: p.fotos && p.fotos.length > 0 ? p.fotos[0] : null,
        subtotal: p.preco * quantidade,
      };
    });
    return { itens, total: itens.reduce((s, i) => s + (i.subtotal || 0), 0) };
  },

  adicionarItem(usuarioId, idProduto, quantidade) {
    const c = carrinhoDe(usuarioId);
    const p = productService.buscarPorId(idProduto);
    validarDisponibilidade(p, quantidade);
    const nova = (c.itens.get(idProduto) || 0) + quantidade;
    if (p.estoque < nova) throw new BadRequestError(`Estoque insuficiente para '${p.nome}'. Disponível: ${p.estoque}.`);
    c.itens.set(idProduto, nova);
    c.atualizadoEm = new Date();
    return carrinhoDto(c);
  },

  atualizarItem(usuarioId, idProduto, quantidade) {
    const c = carrinhoDe(usuarioId);
    if (c.itens.size === 0) throw new NotFoundError('Carrinho não encontrado.');
    const p = productService.buscarPorId(idProduto);
    validarDisponibilidade(p, quantidade);
    if (quantidade <= 0) c.itens.delete(idProduto);
    else c.itens.set(idProduto, quantidade);
    c.atualizadoEm = new Date();
    return carrinhoDto(c);
  },

  removerItem(usuarioId, idProduto) {
    const c = carrinhoDe(usuarioId);
    if (c.itens.delete(idProduto)) c.atualizadoEm = new Date();
    return carrinhoDto(c);
  },

  limpar(usuarioId) {
    const c = carrinhoDe(usuarioId);
    c.itens.clear();
    c.atualizadoEm = new Date();
    return carrinhoDto(c);
  },
};

// ---------------------------------------------------------------- Pedidos
const STATUS_PEDIDO = ['pendente', 'aprovado', 'preparado', 'enviado', 'entregue', 'cancelado'];

function pedidoDto(p) {
  const itens = p.itens.map((i) => ({ idProduto: i.idProduto, quantidade: i.quantidade, precoUnitario: i.precoUnitario, subtotal: i.precoUnitario * i.quantidade }));
  return {
    idPedido: p.idPedido, data: p.data, cep: p.cep, endereco: p.endereco, usuarioId: p.usuarioId,
    status: p.status, concluido: p.concluido, total: itens.reduce((s, i) => s + i.subtotal, 0), itens,
  };
}

function definirStatus(p, status) {
  // A API original lança um Error genérico aqui (resulta em 500); a fake responde 400.
  if (status && !STATUS_PEDIDO.includes(status)) {
    throw new BadRequestError(`Status inválido. Valores permitidos: ${STATUS_PEDIDO.join(', ')}`);
  }
  p.status = status || 'pendente';
  p.concluido = p.status === 'entregue';
}

function buscarPedido(id) {
  const p = db.pedidos.get(id);
  if (!p) throw new NotFoundError(`Pedido com Id ${id} não foi encontrado...`);
  return p;
}

export const pedidoService = {
  criar(dto) {
    if (!dto.itens || dto.itens.length === 0) throw new BadRequestError('O pedido precisa ter pelo menos um item.');
    if (!dto.cep || !dto.cep.trim()) throw new BadRequestError('O CEP do pedido não pode estar vazio.');
    const reservados = productService.reservarEstoque(agruparItens(dto.itens));
    const pedido = {
      idPedido: novoId(), data: new Date().toISOString(), cep: dto.cep,
      endereco: dto.endereco && String(dto.endereco).trim() ? String(dto.endereco).trim() : '',
      usuarioId: dto.usuarioId, itens: reservados,
    };
    definirStatus(pedido, 'pendente');
    db.pedidos.set(pedido.idPedido, pedido);
    return pedidoDto(pedido);
  },
  listar({ usuarioId, status } = {}) {
    return [...db.pedidos.values()]
      .filter((p) => (!usuarioId || p.usuarioId === usuarioId) && (!status || p.status === status))
      .map(pedidoDto);
  },
  buscarPorId: (id) => pedidoDto(buscarPedido(id)),
  atualizar(id, dto) {
    const p = buscarPedido(id);
    if (!dto.cep || !String(dto.cep).trim()) throw new BadRequestError('CEP não pode estar vazio');
    p.cep = dto.cep;
    p.concluido = dto.concluido;
    return pedidoDto(p);
  },
  atualizarStatus(id, status) {
    const p = buscarPedido(id);
    definirStatus(p, status);
    return pedidoDto(p);
  },
  deletar(id) {
    const p = buscarPedido(id);
    if (!p.concluido) productService.devolverEstoque(p.itens);
    db.pedidos.delete(id);
  },
};

// ---------------------------------------------------------------- Avaliações
export const avaliacaoService = {
  criar(produtoId, usuarioId, nota, comentario) {
    productService.buscarPorId(produtoId);
    if ([...db.avaliacoes.values()].some((a) => a.produtoId === produtoId && a.usuarioId === usuarioId)) {
      throw new BadRequestError('Você já avaliou este produto.');
    }
    // A API original lança um Error genérico (500) para nota fora de 1..5; a fake responde 400.
    if (!Number.isInteger(nota) || nota < 1 || nota > 5) throw new BadRequestError('A nota deve ser um inteiro entre 1 e 5.');
    const a = {
      id: novoId(), produtoId, usuarioId, nota,
      comentario: comentario && comentario.trim() ? comentario.trim() : '', data: new Date().toISOString(),
    };
    db.avaliacoes.set(a.id, a);
    return { ...a };
  },
  listarPorProduto: (produtoId) => [...db.avaliacoes.values()].filter((a) => a.produtoId === produtoId).sort((a, b) => b.data.localeCompare(a.data)),
  listarPorUsuario: (usuarioId) => [...db.avaliacoes.values()].filter((a) => a.usuarioId === usuarioId).sort((a, b) => b.data.localeCompare(a.data)),
  mediaPorProduto(produtoId) {
    const lista = this.listarPorProduto(produtoId);
    if (lista.length === 0) return { media: 0, total: 0 };
    const media = lista.reduce((s, a) => s + a.nota, 0) / lista.length;
    return { media: Math.round(media * 10) / 10, total: lista.length };
  },
  deletar(id) {
    if (!db.avaliacoes.delete(id)) throw new NotFoundError(`Avaliação de Id ${id} não encontrada.`);
  },
};

// ---------------------------------------------------------------- Recomendações simples
export const recomendacaoService = {
  produtosRelacionados(produtoId, limite = 4) {
    const produto = productService.buscarPorId(produtoId);
    return productService.listar()
      .filter((p) => p.id !== produtoId && p.ativo && p.categoria && p.categoria === produto.categoria)
      .slice(0, limite);
  },
  maisAvaliados(limite = 5) {
    return productService.listar()
      .filter((p) => p.ativo)
      .map((p) => ({ ...p, ...avaliacaoService.mediaPorProduto(p.id) }))
      .filter((p) => p.total > 0)
      .sort((a, b) => b.media - a.media || b.total - a.total)
      .slice(0, limite);
  },
  emDestaque: (limite = 8) => productService.listar().filter((p) => p.ativo && p.estoque > 0).slice(0, limite),
};
