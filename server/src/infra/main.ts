import express from 'express';
import swaggerUi from 'swagger-ui-express';
import type { Request, Response } from 'express';
import { AppDataSource } from './data.source.js';
import { semearLocais } from './database/seed/locais.seed.js';
import { openapi } from './adapters/in/http/openapi.js';
import { routes } from './adapters/in/http/routes/routes.js';

await AppDataSource.initialize();
// Os locais são inseridos por código (idempotente), não por script SQL manual.
await semearLocais(AppDataSource);

const app = express();
app.use(express.json());
app.get('/openapi.json', (_req: Request, res: Response) => {
    res.json(openapi);
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi, { customSiteTitle: 'Entregas internas — API' }));
app.use(routes);

app.get('/', (_req: Request, res: Response) => {
    res.json({ message: 'Sistema de entregas internas — UFPR' });
});

const porta = Number(process.env.SERVER_PORT ?? 3000);
app.listen(porta, () => {
    console.log(`Servidor rodando na porta ${porta}`);
});
