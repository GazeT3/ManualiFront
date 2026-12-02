import app from './app.js';

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`🧪 Manuali FAKE API rodando na porta ${PORT}`);
  console.log(`📚 Swagger:      http://localhost:${PORT}/api-docs`);
  console.log(`🔍 Health check: http://localhost:${PORT}/health`);
  console.log('👤 Logins do seed (senha 123456): adm@manuali.dev | artesao@manuali.dev | renda@manuali.dev | consumidor@manuali.dev');
});
