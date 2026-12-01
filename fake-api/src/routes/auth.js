import express from 'express';
import { authService } from '../services.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.post('/login', asyncHandler(async (req, res) => {
  const { username, password, tipo } = req.body || {};
  res.json(authService.login({ username, password, tipo }));
}));

router.post('/logout', asyncHandler(async (req, res) => {
  const h = req.headers.authorization;
  if (h && h.startsWith('Bearer ')) authService.logout(h.substring(7));
  res.json({ mensagem: 'Logout realizado com sucesso.' });
}));

export default router;
