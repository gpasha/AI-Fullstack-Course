import { serve } from '@hono/node-server';
import { Hono } from 'hono';

const PORT = Number(process.env.PORT) || 3000;

export const app = new Hono();

app.get('/echo', (c) => {
  const query = Object.create(null);
  const url = new URL(c.req.url);

  for (const [key, value] of url.searchParams) {
    if (query[key] === undefined) {
      query[key] = value;
    } else if (Array.isArray(query[key])) {
      query[key].push(value);
    } else {
      query[key] = [query[key], value];
    }
  }

  return c.json(query);
});

app.get('/technologies', (c) => {
  const technologies = [
    { name: 'JavaScript', category: 'Language' },
    { name: 'Node.js', category: 'Runtime' },
    { name: 'npm', category: 'Package manager' },
    { name: 'HTTP', category: 'Protocol' },
    { name: 'REST API', category: 'Architecture' },
  ];

  return c.json(technologies);
});

app.get('/schedule', (c) => {
  const schedule = [
    { day: 'Monday', time: '18:00', topic: 'Node.js basics' },
    { day: 'Wednesday', time: '18:00', topic: 'HTTP and REST API' },
    { day: 'Friday', time: '18:00', topic: 'Practice' },
  ];

  return c.json(schedule);
});

const methodNotAllowed = (c) => {
  c.header('Allow', 'GET');
  return c.json({ error: 'Method Not Allowed' }, 405);
};

app.all('/echo', methodNotAllowed);
app.all('/technologies', methodNotAllowed);
app.all('/schedule', methodNotAllowed);

app.notFound((c) => c.json({ error: 'Not Found' }, 404));

export const server = serve(
  {
    fetch: app.fetch,
    port: PORT,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  },
);
