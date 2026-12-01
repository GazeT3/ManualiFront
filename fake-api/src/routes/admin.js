import express from 'express';
import { pedidoService, productService, artesaoService, usuarioService, paraPerfilPublico } from '../services.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.get('/metricas/vendas', asyncHandler(async (_req, res) => {
  const pedidos = pedidoService.listar();
  const totalVendas = pedidos.reduce((s, p) => s + p.total, 0);
  res.json({
    totalPedidos: pedidos.length,
    totalVendas,
    pedidosEntregues: pedidos.filter((p) => p.concluido).length,
    pedidosPendentes: pedidos.filter((p) => !p.concluido).length,
    ticketMedio: pedidos.length > 0 ? totalVendas / pedidos.length : 0,
  });
}));

router.get('/metricas/produtos', asyncHandler(async (_req, res) => {
  const produtos = productService.listar();
  res.json({
    totalProdutos: produtos.length,
    produtosAtivos: produtos.filter((p) => p.ativo).length,
    produtosInativos: produtos.filter((p) => !p.ativo).length,
    estoqueTotal: produtos.reduce((s, p) => s + p.estoque, 0),
  });
}));

router.get('/metricas/artesaos', asyncHandler(async (_req, res) => {
  const artesaos = artesaoService.listar();
  res.json({ 'totalArtesãos': artesaos.length, artesaos: artesaos.map(paraPerfilPublico) });
}));

router.get('/metricas/consumidores', asyncHandler(async (_req, res) => {
  const compradores = [...new Set(pedidoService.listar().map((p) => p.usuarioId).filter(Boolean))];
  res.json({ totalUsuarios: usuarioService.listar().length, totalCompradores: compradores.length });
}));

router.get('/metricas/geral', asyncHandler(async (_req, res) => {
  const pedidos = pedidoService.listar();
  const produtos = productService.listar();
  const totalVendas = pedidos.reduce((s, p) => s + p.total, 0);
  res.json({
    totalVendas,
    totalPedidos: pedidos.length,
    totalProdutos: produtos.length,
    'totalArtesãos': artesaoService.listar().length,
    totalUsuarios: usuarioService.listar().length,
    ticketMedio: pedidos.length > 0 ? totalVendas / pedidos.length : 0,
    produtosAtivos: produtos.filter((p) => p.ativo).length,
    pedidosPendentes: pedidos.filter((p) => !p.concluido).length,
  });
}));

export default router;
