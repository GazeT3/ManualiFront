import { authService } from '../services.js';
import { lerTokenBearer, lerJwt } from '../utils/jwt.js';

const PAPEIS_JWT = { ARTESAO: 'artesao', ADMIN: 'adm', CONSUMIDOR: 'comprador' };

// Aceita os dois tokens da API: o opaco de /api/auth/login e o JWT de /api/v1/auth/*.
function lerSessao(req) {
  const token = lerTokenBearer(req);
  if (!token) return null;
  try {
    const { id, papel } = authService.validarToken(token);
    return { id, papel };
  } catch {
    const payload = lerJwt(req);
    if (!payload) return null;
    return { id: payload.sub, papel: PAPEIS_JWT[payload.papel] || 'comprador' };
  }
}

export default function exigirDonoArtesaoOuAdm(req, res, next) {
  const sessao = lerSessao(req);
  if (!sessao) return res.status(401).json({ erro: 'Token não fornecido ou inválido.' });
  const ehDono = sessao.papel === 'artesao' && sessao.id === req.params.id;
  if (!ehDono && sessao.papel !== 'adm') {
    return res.status(403).json({ erro: 'Acesso negado. Apenas o próprio artesão ou um administrador pode alterar este perfil.' });
  }
  req.usuario = sessao;
  next();
}
