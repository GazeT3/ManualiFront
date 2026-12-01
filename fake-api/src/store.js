import { seed } from './seed.js';

// "Banco de dados" em memória. Tudo some ao reiniciar (ou ao chamar POST /__reset).
export const db = {};

export function resetDb() {
  db.usuarios = new Map();
  db.artesaos = new Map();
  db.adms = new Map();
  db.produtos = new Map();
  db.pedidos = new Map();
  db.carrinhos = new Map();
  db.avaliacoes = new Map();
  db.tokens = new Map();
  seed(db);
}

resetDb();
