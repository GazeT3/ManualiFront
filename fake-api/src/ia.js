// Módulo de IA: sempre usa o fallback local determinístico da API original
// (categoria + similaridade de vendas semanais). Nenhuma chamada a LLM externo.
import { createRequire } from 'node:module';
import { BadRequestError, NotFoundError } from './utils/errors.js';

const require = createRequire(import.meta.url);

const produtos = require('./data/produtos-ia.json').map((p) => ({
  id: String(p.id ?? p.product_id ?? ''),
  nome: p.nome ?? p.name ?? '',
  categoria: p.categoria ?? p.category ?? '',
  unidade: p.unidade ?? p.unit ?? '',
  ativo: p.ativo !== false,
}));
const vendas = require('./data/vendas-semanais-ia.json');

const buscarProduto = (id) => produtos.find((p) => p.id === String(id)) || null;
const ativos = () => produtos.filter((p) => p.ativo === true);
const vendasDe = (id) => vendas.filter((v) => v.product_id === String(id));

function resumirVendas(lista) {
  if (!lista.length) return { semanas: 0, mediaVendida: 0, totalVendido: 0, totalDevolvido: 0, estoqueFinal: 0 };
  const totalVendido = lista.reduce((s, v) => s + Number(v.units_sold || 0), 0);
  const totalDevolvido = lista.reduce((s, v) => s + Number(v.units_returned || 0), 0);
  return {
    semanas: lista.length,
    mediaVendida: Number((totalVendido / lista.length).toFixed(2)),
    totalVendido,
    totalDevolvido,
    estoqueFinal: Number(lista[lista.length - 1]?.stock_end ?? 0),
  };
}

const resumoProduto = (p) => ({ id: p.id, nome: p.nome, categoria: p.categoria, unidade: p.unidade, ...resumirVendas(vendasDe(p.id)) });

function scoreCandidato(base, cand) {
  let score = 0;
  if (base.categoria && cand.categoria === base.categoria) score += 5;
  score += Math.max(0, 3 - Math.abs(base.mediaVendida - cand.mediaVendida) / 20);
  score += Math.max(0, 1 - Math.abs(base.estoqueFinal - cand.estoqueFinal) / 200);
  return Number(score.toFixed(4));
}

const itemRecomendado = (c, motivo) => ({
  id: c.id, nome: c.nome, categoria: c.categoria, unidade: c.unidade,
  mediaVendida: c.mediaVendida, totalVendido: c.totalVendido, estoqueFinal: c.estoqueFinal, motivo,
});

const limiteFinalDe = (limite) => Math.max(1, Math.min(10, Number(limite) || 4));

export const iaRecomendacaoService = {
  recomendarPorProduto(produtoId, limite = 4) {
    const produto = buscarProduto(produtoId);
    if (!produto) throw new NotFoundError(`Produto com Id ${produtoId} não foi encontrado.`);
    const base = resumoProduto(produto);
    const candidatos = ativos().filter((p) => p.id !== produto.id).map(resumoProduto);
    if (candidatos.length === 0) {
      return { produto: base, recomendacoes: [], justificativa: 'Não há outros produtos ativos no catálogo.', modelo: 'fallback-local' };
    }
    const recomendacoes = candidatos
      .map((c) => ({ ...c, _score: scoreCandidato(base, c) }))
      .sort((a, b) => b._score - a._score || b.totalVendido - a.totalVendido)
      .slice(0, limiteFinalDe(limite))
      .map((c) => itemRecomendado(c, c.categoria === base.categoria
        ? `Mesma categoria (${base.categoria}) e perfil de vendas próximo ao produto base.`
        : 'Perfil de vendas próximo ao produto base, útil como alternativa/complemento.'));
    return {
      produto: base, recomendacoes,
      justificativa: 'Fallback local (sem IA configurada): recomendação por categoria e similaridade de vendas semanais.',
      modelo: 'fallback-local',
    };
  },

  buscarPorTexto(consulta, limite = 4) {
    const textoConsulta = String(consulta || '').trim();
    if (!textoConsulta) throw new BadRequestError('consulta é obrigatória.');
    const q = textoConsulta.toLowerCase();
    const recomendacoes = ativos().map(resumoProduto)
      .filter((c) => [c.nome, c.categoria, c.id].some((v) => String(v).toLowerCase().includes(q)))
      .slice(0, limiteFinalDe(limite))
      .map((c) => itemRecomendado(c, `Corresponde à consulta "${textoConsulta}" por nome/categoria/id.`));
    return {
      consulta: textoConsulta, recomendacoes,
      justificativa: 'Fallback local (sem IA configurada): busca textual simples no catálogo mockado.',
      modelo: 'fallback-local',
    };
  },
};
