# Build e execução

- `server/`: servidor TypeScript (Node 24, Express 5, TypeORM, PostgreSQL).
- `client/`: front-end React + Vite para visualizar as encomendas (seção 3).

Antes de tudo, crie o `.env` a partir do exemplo (a partir da raiz do projeto):

```bash
cp .env.example .env
```

## Pré-requisitos

| Modo | Precisa de |
|------|-----------|
| Local (desenvolvimento) | Node >= 24, npm, um PostgreSQL acessível (pode ser o do Docker) |
| Docker | Docker + Docker Compose |


## 1. Desenvolvimento local 

1. Suba apenas o banco com Docker (a partir da raiz do projeto; usa `DB_PORT` do `.env`):
   ```bash
   docker compose up -d db
   ```
   Se preferir um Postgres próprio, ajuste o `DATABASE_URL` para ele.

2. Instale as dependências e rode com recarga automática:
   ```bash
   cd server
   npm install
   npm run dev
   ```
   O `dev` usa `tsx watch` e lê `../.env`. O servidor sobe em `http://localhost:SERVER_PORT`.

   Na subida, os locais iniciais são inseridos na tabela `locais` por código (idempotente). Se o banco já existia com o esquema antigo (locais como JSON em `encomendas`), recrie-o: `docker compose down -v`.

3. Verificar se está de pé:
   ```bash
   curl http://localhost:SERVER_PORT/
   curl http://localhost:SERVER_PORT/locais
   curl http://localhost:SERVER_PORT/encomendas
   ```

### Scripts (`package.json`)

| Comando | O que faz |
|---------|-----------|
| `npm run dev` | Roda `src/infra/main.ts` com `tsx watch` (recarrega ao salvar) |
| `npm run typecheck` | Checa os tipos sem gerar arquivos |
| `npm run build` | Compila TypeScript para `dist/` |
| `npm start` | Roda o build (`dist/infra/main.js`); lê `../.env` se existir |

### Build e execução local do compilado

```bash
cd server
npm run build
npm start
```

## 2. Docker

A partir da **raiz do projeto**:

```bash
docker compose up --build        # banco + servidor + front-end, em primeiro plano
docker compose up --build -d     # em segundo plano
```

- Front-end: `http://localhost:${CLIENT_PORT}` (padrão 8080). É servido por nginx, que repassa `/api/...` ao servidor dentro da rede do compose.
- Servidor: `http://localhost:${SERVER_PORT}`; documentação Swagger em `http://localhost:${SERVER_PORT}/docs`.
- Banco: `127.0.0.1:${DB_PORT}` (padrão 5432). Os dados ficam no volume `pgdata`.
- O servidor só inicia depois que o banco passa no healthcheck.

Comandos úteis:

```bash
docker compose logs -f server    # logs do servidor
docker compose build server      # rebuild só do servidor
docker compose build client      # rebuild só do front-end
docker compose down              # para tudo (mantém os dados)
docker compose down -v           # para tudo E apaga o banco
```

### Build só da imagem do servidor

```bash
docker build -t campus-server ./server
```

### Build só da imagem do front-end

```bash
docker build -t campus-client ./client
```

A imagem espera as variáveis `SERVER_HOST` e `SERVER_PORT` (o compose as define) para saber onde está o servidor.

## 3. Front-end (`client/`)

Com o servidor rodando (seção 1 ou 2):

```bash
cd client
npm install
npm run dev        # http://localhost:5173
```

O front-end chama `/api/...`; em desenvolvimento o Vite repassa essas chamadas ao servidor (`http://localhost:3000` por padrão, pois o servidor não habilita CORS). Se o servidor estiver em outra porta ou endereço:

```bash
API_URL=http://localhost:4000 npm run dev
```

| Comando | O que faz |
|---------|-----------|
| `npm run dev` | Servidor de desenvolvimento do Vite, com recarga |
| `npm run typecheck` | Checa os tipos |
| `npm run build` | Checa os tipos e gera `dist/` |

A tela lista as encomendas (10 por página, por prioridade e, em empate, da mais antiga para a mais recente), com filtros de prioridade, situação e período de criação. Clicar no código abre o detalhe e o histórico de movimentação. A aba "Nova encomenda" cadastra uma encomenda (`POST /encomendas`); os locais vêm de `GET /locais`. Para ter dados, cadastre encomendas conforme [`EXEMPLO-API-CADASTRO.md`](EXEMPLO-API-CADASTRO.md).
