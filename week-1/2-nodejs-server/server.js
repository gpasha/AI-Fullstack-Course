import { createServer } from 'node:http';

const PORT = Number(process.env.PORT) || 3000;
const routes = new Set(['/echo', '/technologies', '/schedule']);

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);

  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

export const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (!routes.has(url.pathname)) {
    sendJson(res, 404, { error: 'Not Found' });
    return;
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  if (url.pathname === '/technologies') {
    const technologies = [
      { name: 'JavaScript', category: 'Language' },
      { name: 'Node.js', category: 'Runtime' },
      { name: 'npm', category: 'Package manager' },
      { name: 'HTTP', category: 'Protocol' },
      { name: 'REST API', category: 'Architecture' },
    ];

    sendJson(res, 200, technologies);
    return;
  }

  if (url.pathname === '/schedule') {
    const schedule = [
      { day: 'Monday', time: '18:00', topic: 'Node.js basics' },
      { day: 'Wednesday', time: '18:00', topic: 'HTTP and REST API' },
      { day: 'Friday', time: '18:00', topic: 'Practice' },
    ];

    sendJson(res, 200, schedule);
    return;
  }

  const query = Object.create(null);

  for (const [key, value] of url.searchParams) {
    if (query[key] === undefined) {
      query[key] = value;
    } else if (Array.isArray(query[key])) {
      query[key].push(value);
    } else {
      query[key] = [query[key], value];
    }
  }

  sendJson(res, 200, query);
});

server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
