# Manuali — Frontend

Aplicação web da Manuali para compradores, artesãos e administradores. O frontend usa Next.js e se comunica com a API real do repositório irmão `APIManuali`; a `fake-api` não é necessária para executar esta integração.

## Demonstração

| Item | Link |
|---|---|
| Vídeo do fluxo completo | https://youtu.be/6jiljP8BXx4 |
| Aplicação publicada | https://manuali-front.vercel.app |
| Documentação da API (Swagger) | https://manuali-api.onrender.com/api-docs |

## Requisitos

- Node.js 20.9 ou superior e npm
- PostgreSQL local ou acessível pela rede
- Repositórios `ManualiFront` e `APIManuali` disponíveis lado a lado

## Iniciar localmente

### 1. Configurar e iniciar a API

No terminal, a partir da pasta que contém os repositórios `ManualiFront` e `APIManuali`:

```powershell
cd APIManuali
npm install
Copy-Item .env.example .env
```

Edite `APIManuali/.env` e troque `SUA_SENHA` em `DATABASE_URL` pela senha do usuário `postgres`. Os demais valores do `.env.example` são adequados para desenvolvimento local. O banco `manuali` não precisa existir: o Prisma o cria no passo seguinte.

Crie as tabelas e os dados de demonstração:

```powershell
npm run db:migrate
npm run db:seed
```

Inicie a API na porta 3001 (o `.env` é carregado automaticamente):

```powershell
npm run dev
```

Confira se está disponível em <http://localhost:3001/health>. A documentação Swagger fica em <http://localhost:3001/api-docs>.

### 2. Configurar e iniciar o frontend

Em outro terminal, na pasta `ManualiFront`:

```powershell
cd manuali-front
npm install
```

Copie `manuali-front/.env.example` para `manuali-front/.env.local`:

```powershell
Copy-Item .env.example .env.local
```

O valor padrão (`NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1`) aponta para a API local.

Inicie a aplicação:

```powershell
npm run dev
```

Abra <http://localhost:3000>. Para gerar e iniciar a versão de produção local:

```powershell
npm run build
npm start
```

## Contas de demonstração

O seed da API cria estas contas para desenvolvimento local (senha `123456` para todas):

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | `adm@manuali.dev` | `123456` |
| Artesão | `artesao@manuali.dev` | `123456` |
| Comprador | `consumidor@manuali.dev` | `123456` |

Use a opção de perfil correspondente na tela `/login`. O cadastro público cria contas de artesão ou comprador; contas de administrador são apenas para acesso administrativo. Essas credenciais são exclusivamente de teste e não devem ser usadas em produção.

## Páginas

### Acesso público

- `/` — página inicial
- `/acervo` — busca e catálogo de produtos
- `/product/[id]` — detalhes do produto
- `/lojas` e `/lojas/[artesaoId]` — lojas e perfil público do artesão
- `/sobre` — apresentação da Manuali
- `/login` e `/registro` — autenticação e cadastro

### Comprador

- `/minha-conta` — dados da conta
- `/minhas-avaliacoes` — avaliações
- `/meus-pedidos` e `/meus-pedidos/[id]` — pedidos e detalhes
- `/checkout/endereco`, `/checkout/pagamento` e `/checkout/confirmacao` — finalização da compra

### Artesão

- `/artesao` — dashboard
- `/artesao/produtos` — produtos e estoque
- `/artesao/produtos/novo` e `/artesao/produtos/[id]/editar` — cadastro e edição
- `/artesao/pedidos` — pedidos recebidos
- `/artesao/loja` — informações públicas da loja

### Administrador

- `/admin` — dashboard
- `/admin/artesaos` — artesãos e curadoria
- `/admin/produtos` — produtos
- `/admin/usuarios` — usuários
- `/admin/vendas` — vendas
- `/admin/relatorios` — relatórios

O acesso às áreas protegidas é limitado ao perfil correspondente. `/dashboard` encaminha o usuário autenticado para a área inicial do seu perfil.

## Deploy (Vercel)

O frontend é publicado na [Vercel](https://vercel.com) e consome a API publicada no Render (veja o README do `APIManuali`).

| Item | Valor |
|---|---|
| Frontend | https://manuali-front.vercel.app |
| API | https://manuali-api.onrender.com |

> A Vercel publica a partir do fork `GazeT3/ManualiFront` (branch `main`). Depois de cada merge na `main` deste repositório, abra o fork e clique em **Sync fork → Update branch** para disparar o novo deploy.

1. Na Vercel, **Add New > Project** e importe o repositório `ManualiFront`.
2. Em **Root Directory**, selecione `manuali-front` (o framework Next.js é detectado sozinho).
3. Em **Environment Variables**, crie `NEXT_PUBLIC_API_URL` com a URL pública da API + `/api/v1`, por exemplo `https://manuali-api.onrender.com/api/v1`.
4. Clique em **Deploy**. Cada push na branch de produção gera um novo deploy.

`NEXT_PUBLIC_API_URL` é embutida no bundle durante o build: se a URL da API mudar, refaça o deploy na Vercel.

## Comandos úteis

Na pasta `manuali-front`:

```powershell
npm run lint
npm run build
```

Na pasta `APIManuali`, os testes da API podem ser executados com:

```powershell
npm test
```

Não versione arquivos `.env` ou `.env.local`; eles podem conter configurações e credenciais locais.
