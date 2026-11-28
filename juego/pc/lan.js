// AULA EN VIVO por la red Wi-Fi del aula (v2.12) — versión de PC (Electron). Igual que android/.../LanServer.java:
// - Profesor: servidor HTTP mínimo (47123) que recibe los "latidos" de los estudiantes + respondedor UDP (47124)
//   para que las apps de los estudiantes encuentren el aula solas.
// - Estudiante: busca el aula (difusión UDP) y envía latidos (HTTP POST) en segundo plano.
const http = require('http'), dgram = require('dgram'), os = require('os');
const PORT = 47123, FIND_PORT = 47124, MAX_BODY = 4096, MAX_CLIENTS = 200;

let server = null, udp = null, info = '{}', cid = '';
const beats = new Map(); // clave → { b, t }
const found = new Map(); // ip → { r, t }
let sendState = { ok: false, at: 0 }, sending = false;

function localIps() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if ((a.family === 'IPv4' || a.family === 4) && !a.internal) out.push(a.address);
  return out;
}
function broadcasts() {
  const out = ['255.255.255.255'];
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) {
    if (!(a.family === 'IPv4' || a.family === 4) || a.internal || !a.netmask) continue;
    const ip = a.address.split('.').map(Number), m = a.netmask.split('.').map(Number);
    out.push(ip.map((v, i) => (v & m[i]) | (~m[i] & 255)).join('.'));
  }
  return out;
}
const status = (err) => JSON.stringify(Object.assign({ ok: !err, port: PORT, ips: localIps() }, err ? { err } : {}));

function reply(res, code, body) {
  res.writeHead(code, { 'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Private-Network': 'true', 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'close'
  });
  res.end(body);
}

function serve(infoJson, classId) {
  info = infoJson || '{}'; cid = classId || '';
  if (server) return status();
  try {
    server = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://x');
      if (req.method === 'OPTIONS') return reply(res, 204, '');
      if (req.method === 'GET' && u.pathname === '/cellbound') return reply(res, 200, info);
      if (req.method === 'POST' && u.pathname === '/latido') {
        let body = '', size = 0, dead = false;
        req.on('data', (c) => { size += c.length; if (size > MAX_BODY) { dead = true; reply(res, 413, '{"ok":false}'); req.destroy(); } else body += c; });
        req.on('end', () => {
          if (dead) return;
          const k = u.searchParams.get('k') || '';
          if (!k || k.length > 80) return reply(res, 400, '{"ok":false}');
          if (!beats.has(k) && beats.size >= MAX_CLIENTS) return reply(res, 429, '{"ok":false}');
          beats.set(k, { b: body, t: Date.now() });
          reply(res, 200, '{"ok":true,"info":' + info + '}');
        });
        return;
      }
      reply(res, 404, '{"ok":false}');
    });
    server.on('error', () => { try { server.close(); } catch (e) {} server = null; });
    server.listen(PORT, '0.0.0.0');
  } catch (e) { server = null; return status('No se pudo abrir el puerto ' + PORT + ': ' + e.message); }
  try {
    udp = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    udp.on('message', (msg, rinfo) => {
      const m = msg.toString('utf8'); if (!m.startsWith('CELLBOUND?')) return;
      const want = m.slice(10).trim(); if (want && cid && want !== cid) return; // otra clase
      const r = Buffer.from('CELLBOUND!' + PORT + '|' + cid + '|' + info, 'utf8');
      udp.send(r, rinfo.port, rinfo.address);
    });
    udp.on('error', () => { try { udp.close(); } catch (e) {} udp = null; });
    udp.bind(FIND_PORT, () => { try { udp.setBroadcast(true); } catch (e) {} });
  } catch (e) { udp = null; }
  return status();
}
function stop() { try { if (server) server.close(); } catch (e) {} try { if (udp) udp.close(); } catch (e) {} server = null; udp = null; }
function beatsJson() { const now = Date.now(); return JSON.stringify([...beats].map(([k, v]) => ({ k, b: v.b, age: now - v.t }))); }

function find(classId) {
  try {
    const s = dgram.createSocket('udp4'), q = Buffer.from('CELLBOUND?' + (classId || ''), 'utf8');
    s.on('message', (msg, rinfo) => { const m = msg.toString('utf8'); if (m.startsWith('CELLBOUND!')) found.set(rinfo.address, { r: m.slice(10), t: Date.now() }); });
    s.on('error', () => { try { s.close(); } catch (e) {} });
    s.bind(() => {
      try { s.setBroadcast(true); } catch (e) {}
      const shout = () => { for (const a of broadcasts()) s.send(q, FIND_PORT, a, () => {}); };
      shout(); setTimeout(shout, 900); setTimeout(() => { try { s.close(); } catch (e) {} }, 2000);
    });
  } catch (e) {}
}
function foundJson() { const now = Date.now(); return JSON.stringify([...found].map(([ip, v]) => ({ ip, r: v.r, age: now - v.t }))); }

function send(host, port, key, body) {
  if (sending) return; sending = true;
  const done = (s) => { sendState = Object.assign({ at: Date.now() }, s); sending = false; };
  try {
    const req = http.request({ host, port, path: '/latido?k=' + encodeURIComponent(key), method: 'POST', timeout: 3000, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': Buffer.byteLength(body) } }, (res) => {
      let r = ''; res.on('data', (c) => { if (r.length < 16384) r += c; }); res.on('end', () => done({ ok: res.statusCode === 200, resp: r }));
    });
    req.on('timeout', () => req.destroy(new Error('sin respuesta')));
    req.on('error', (e) => done({ ok: false, err: e.message }));
    req.end(body);
  } catch (e) { done({ ok: false, err: e.message }); }
}

module.exports = {
  lanServe: (infoJson, classId) => serve(infoJson, classId), lanStop: stop, lanBeats: beatsJson,
  lanFind: (classId) => find(classId), lanFound: foundJson, lanSend: (h, p, k, b) => send(h, +p, k, b),
  lanSendState: () => JSON.stringify(sendState), lanIps: () => JSON.stringify(localIps()), PORT, FIND_PORT
};
