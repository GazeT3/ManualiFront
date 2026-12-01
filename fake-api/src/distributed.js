// Simula o "Serviço de Recomendações" (porta 3002 na API original) dentro do
// mesmo processo. O scoring é o mesmo código da API original; só não há
// worker_threads nem salto de rede reais — os campos de resposta são mantidos.
import os from 'node:os';
import { performance } from 'node:perf_hooks';
import { randomUUID } from 'node:crypto';
import { gerarRelatorioRecomendacoes } from './utils/scoring.js';
import { carregarCatalogoPadrao, expandirCatalogo, projetarProduto } from './utils/catalogo.js';

export const LIMIAR_PARALELO = Number(process.env.PARALELO_MIN_PRODUTOS || 100);
export const DESTINO = 'http://localhost:3002 (simulado)';

function obterProdutos(body = {}) {
  const enviados = Array.isArray(body.produtos) && body.produtos.length > 0;
  const base = enviados ? body.produtos : carregarCatalogoPadrao();
  const fator = Math.min(Math.max(1, Number(body.fatorExpansao) || 1), 50);
  return { produtos: expandirCatalogo(base.map(projetarProduto), fator), fonteDados: enviados ? 'api-principal' : 'catalogo-servico' };
}

const limiteDe = (body = {}) => Math.max(1, Math.min(20, Number(body.limitePorProduto) || 4));

function resumir(relatorio) {
  return {
    totalProdutos: relatorio.totalProdutos,
    limitePorProduto: relatorio.limitePorProduto,
    workers: relatorio.workers || 1,
    modoExecutado: relatorio.modoExecutado,
    totalItens: relatorio.itens.length,
    amostra: relatorio.itens.slice(0, 2).map((i) => ({
      produto: i.produtoNome,
      recomendacoes: i.recomendacoes.slice(0, 3).map((r) => ({ id: r.id, nome: r.nome, score: r.score })),
    })),
  };
}

export function health() {
  return {
    status: 'ok', servico: 'recomendacao-service', pid: process.pid, limiarParalelo: LIMIAR_PARALELO,
    timestamp: new Date().toISOString(), requestId: randomUUID(),
  };
}

export function relatorioSequencial(body = {}) {
  const inicio = performance.now();
  const { produtos, fonteDados } = obterProdutos(body);
  const relatorio = { ...gerarRelatorioRecomendacoes(produtos, limiteDe(body)), workers: 1, modoExecutado: 'sequencial' };
  return {
    modo: 'sequencial', fonteDados, duracaoMs: Number((performance.now() - inicio).toFixed(2)),
    ...resumir(relatorio), relatorio: body.incluirItens ? relatorio.itens : undefined, requestId: randomUUID(),
  };
}

export function relatorioParalelo(body = {}) {
  const inicio = performance.now();
  const { produtos, fonteDados } = obterProdutos(body);
  const base = gerarRelatorioRecomendacoes(produtos, limiteDe(body));
  const abaixo = body.forcarParalelo !== true && base.totalProdutos < LIMIAR_PARALELO;
  const cpu = Math.max(1, os.cpus().length);
  const desejados = body.workers ? Number(body.workers) : cpu;
  const workers = abaixo ? 1 : Math.max(1, Math.min(desejados, base.totalProdutos || 1, cpu));
  const relatorio = {
    ...base, workers,
    modoExecutado: abaixo ? 'sequencial (abaixo do limiar)' : workers === 1 ? 'sequencial' : 'paralelo',
  };
  return {
    modo: 'paralelo', fonteDados, duracaoMs: Number((performance.now() - inicio).toFixed(2)), limiar: LIMIAR_PARALELO,
    ...resumir(relatorio), relatorio: body.incluirItens ? relatorio.itens : undefined, requestId: randomUUID(),
  };
}
