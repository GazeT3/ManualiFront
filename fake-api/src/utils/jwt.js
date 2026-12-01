import jwt from 'jsonwebtoken';

export const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-manuali-compat';

export const assinarToken = (payload) => jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });

export function lerTokenBearer(req) {
  const h = req.headers.authorization;
  return h && h.startsWith('Bearer ') ? h.slice(7) : null;
}

// Payload do JWT ou null quando ausente/inválido.
export function lerJwt(req) {
  const token = lerTokenBearer(req);
  if (!token) return null;
  try { return jwt.verify(token, JWT_SECRET); } catch { return null; }
}
