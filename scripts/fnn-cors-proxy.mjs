#!/usr/bin/env node
/**
 * Minimal zero-dependency CORS proxy for connecting browser CutSheet to a local fnn JSON-RPC node.
 * Usage: FNN_RPC_URL=http://127.0.0.1:8227 PORT=8787 node scripts/fnn-cors-proxy.mjs
 */
import http from 'node:http';

const TARGET = process.env.FNN_RPC_URL || 'http://127.0.0.1:8227';
const PORT = Number(process.env.PORT || 8787);

const ALLOWED_METHODS = new Set([
  'node_info',
  'list_channels',
  'new_invoice',
  'get_invoice',
  'send_payment',
  'get_payment',
]);

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Only POST JSON-RPC requests are allowed.' }));
    return;
  }

  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const rawBody = Buffer.concat(chunks).toString('utf8');
    const parsed = JSON.parse(rawBody);

    if (!parsed || typeof parsed.method !== 'string' || !ALLOWED_METHODS.has(parsed.method)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          jsonrpc: '2.0',
          id: parsed?.id ?? null,
          error: { code: -32601, message: `Method "${parsed?.method}" is not allow-listed by CutSheet proxy.` },
        })
      );
      return;
    }

    const upstream = await fetch(TARGET, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: rawBody,
    });
    const text = await upstream.text();
    res.writeHead(upstream.status, { 'Content-Type': 'application/json' });
    res.end(text);
  } catch (err) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32000,
          message: err instanceof Error ? err.message : 'Upstream fnn node unreachable.',
        },
      })
    );
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`CutSheet fnn CORS proxy listening on http://127.0.0.1:${PORT} -> ${TARGET}`);
});
