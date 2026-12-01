# Manuali FAKE API

Simulação da **ManualiAPI** (APIManuali) para desenvolver o front sem Postgres, Prisma, Ollama nem o
serviço de recomendações na porta 3002. Tudo roda em **um único processo, em memória**: os dados voltam ao
seed ao reiniciar (ou ao chamar `POST /__reset`).

```bash
npm install
npm start          # http://localhost:3001  (PORT=4000 npm start para trocar)
npm test           # 14 testes de fumaça (node:test, sem dependências extras)
```

Swagger: `http://localhost:3001/api-docs` (o mesmo `swagger.yaml` da API original).

## O que é igual à original

- **Mesmas rotas** (as 56 operações do swagger + `/api/v1/*` do ManualiFront), mesmos formatos de resposta,
  mesmos status HTTP e mensagens de erro (`{ "erro": "..." }`; validação devolve `{ erro, details }`).
- O **validador** (`validator.js`), o **tratador de erros**, a **paginação** (`X-Total-Count`) e o **scoring** de
  recomendações são o código original, copiado sem alterações.
- Regras de negócio: unicidade (409), perfil público do artesão sem CPF/e-mail (DEF06), PUT/DELETE de artesão só
  pelo dono ou adm (aceita o token opaco de `/api/auth/login` **e** o JWT de `/api/v1/auth/*`), reserva de estoque
  tudo-ou-nada no pedido, devolução de estoque ao excluir pedido não concluído, carrinho por `usuarioId`, etc.
- Falhas de segurança conhecidas da original (admin/checkout sem autenticação — DEF01/DEF07/DEF08) **foram mantidas**.

## Dados do seed (senha de todos: `123456`)

| Papel | E-mail | Username (login `/api/auth/login`) |
|---|---|---|
| Admin | `adm@manuali.dev` | `Administrador` (`tipo: "adm"`) |
| Artesã | `artesao@manuali.dev` | `Maria Artesã` (`tipo: "artesao"`) |
| Artesã | `renda@manuali.dev` | `Ateliê Renda de Olinda` (`tipo: "artesao"`) |
| Consumidor | `consumidor@manuali.dev` | `João Consumidor` (`tipo: "usuario"`) |

No `/api/v1/auth/login` o login é por e-mail (`enderecoEmail`, `senhaAcesso`, `papelDesejado`: `CONSUMIDOR` | `ARTESAO` | `ADMIN`).

11 produtos nas 5 categorias do front (ids `b0000000-0000-4000-8000-0000000000NN`, NN = 01..11). O 10 está
**sem estoque** e o 11 está **inativo**, para testar esses estados. IDs de usuários: ver `src/seed.js`.

## Extras que só existem na fake

| Recurso | Para quê |
|---|---|
| `POST /__reset` | Restaura o seed (útil entre testes do front) |
| `FAKE_LATENCY_MS=800 npm start` | Atraso artificial em todas as respostas (testar loading) |
| Header `X-Fake-Api: true` | Identifica que a resposta veio da fake |

## Diferenças deliberadas em relação à original

1. **Sem Postgres**: persistência em memória; senhas ficam em texto puro (não há bcrypt).
2. **IA**: `/api/recomendacoes/ia/*` usa sempre o *fallback local* (`modelo: "fallback-local"`), sem chamar LLM.
   Os datasets `produtos-ia.json` / `vendas-semanais-ia.json` são os originais.
3. **Serviço distribuído simulado**: `/api/recomendacoes/distribuido/*` calcula o relatório no mesmo processo
   (sem `worker_threads` nem HTTP real para a porta 3002). Os campos de resposta (`workers`, `modoExecutado`,
   `limiar`, `fonteSolicitada`…) são mantidos; `destino` vem como `http://localhost:3002 (simulado)`.
4. **Erros que na original viravam 500** aqui viram **400** com mensagem clara: status de pedido inválido e nota
   de avaliação fora de 1–5.
5. `POST /api/v1/produtos` sem título responde 400 (na original estourava no banco).
6. `/api/recomendacoes/relacionados/:id` não embaralha o resultado (ordem estável, melhor para testes).
7. A artesã do seed `Maria Artesã` tem um CPF com dígito verificador válido (o da original não passava no próprio
   validador do `PUT`).
