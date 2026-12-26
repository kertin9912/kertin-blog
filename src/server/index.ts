import { Hono } from 'hono';

const app = new Hono();

app.get('/api/health', (c) => c.json({ ok: true, service: 'long-view' }));
app.notFound((c) => c.json({ error: 'Not found' }, 404));

export default app;
