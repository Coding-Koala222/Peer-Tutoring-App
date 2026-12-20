import express from 'express';
import { resolve } from 'node:path';
import { createApi } from './api';

process.env.NODE_ENV = 'production';
const api = await createApi();
const app = express();
app.use(api.app);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Unknown endpoint.' }));
app.use(express.static(resolve('dist')));
app.use((req, res) => {
  if (req.method === 'GET') res.sendFile(resolve('dist/index.html'));
  else res.sendStatus(404);
});
const server = app.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => {
  console.log(`Maybeck Peer Tutoring is listening on port ${process.env.PORT || 3000}`);
});
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => server.close(() => { void api.close().finally(() => process.exit(0)); }));
}
