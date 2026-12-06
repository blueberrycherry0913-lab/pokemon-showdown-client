'use strict';
/**
 * Fan-game local dev server (see FANGAME_CHANGES.md, 2026-12-05).
 *
 * Replaces `npx http-server -c-1` for local testing:
 *   1. Serves the client repo root as static files, with caching disabled
 *      (testclient pages load JS without cache-busters).
 *   2. Relays login requests: POST /~~<server>/action.php is forwarded to
 *      https://play.pokemonshowdown.com/~~<server>/action.php from Node and the
 *      answer is passed back. Browsers block the page from calling the login
 *      server directly (it sends no CORS headers for localhost), so without this
 *      the test client can't log in to registered accounts.
 *
 * Listens on 127.0.0.1 only: nobody else on the network can reach these files
 * (config/testclient-key.js holds passwords) or use the relay.
 * Request bodies (which contain passwords) are never logged.
 *
 * Usage: node build-tools/fangame-dev-server.js [port]   (default 8080)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = parseInt(process.argv[2] || '8080', 10);
const HOST = '127.0.0.1';
const ROOT = path.resolve(__dirname, '..');
const LOGIN_SERVER = 'https://play.pokemonshowdown.com';
const RELAY_PATH = /^\/~~[A-Za-z0-9.:-]+\/action\.php$/;
const MAX_BODY = 64 * 1024;

const MIME = {
	'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.map': 'application/json; charset=utf-8',
	'.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg',
	'.wav': 'audio/wav', '.ogg': 'audio/ogg', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};

function send(res, status, body, type = 'text/plain; charset=utf-8') {
	res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
	res.end(body);
}

async function relayLogin(req, res, pathname, search) {
	let size = 0;
	const chunks = [];
	for await (const chunk of req) {
		size += chunk.length;
		if (size > MAX_BODY) return send(res, 413, 'Request too large');
		chunks.push(chunk);
	}
	try {
		const upstream = await fetch(LOGIN_SERVER + pathname + search, {
			method: 'POST',
			headers: { 'Content-Type': req.headers['content-type'] || 'application/x-www-form-urlencoded' },
			body: Buffer.concat(chunks),
		});
		const text = await upstream.text();
		console.log(`[relay] ${pathname} -> ${upstream.status}`);
		send(res, upstream.status, text, upstream.headers.get('content-type') || 'text/plain; charset=utf-8');
	} catch (err) {
		console.log(`[relay] ${pathname} failed: ${err.message}`);
		send(res, 502, 'Login relay could not reach the login server');
	}
}

function serveStatic(res, pathname) {
	let rel;
	try {
		rel = decodeURIComponent(pathname);
	} catch {
		return send(res, 400, 'Bad path');
	}
	const file = path.resolve(ROOT, '.' + rel);
	if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return send(res, 403, 'Forbidden');
	fs.stat(file, (err, stat) => {
		if (err || !stat.isFile()) return send(res, 404, 'Not found');
		res.writeHead(200, {
			'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
			'Content-Length': stat.size,
			'Cache-Control': 'no-store',
		});
		fs.createReadStream(file).pipe(res);
	});
}

const server = http.createServer((req, res) => {
	const { pathname, search } = new URL(req.url, `http://${HOST}`);
	if (RELAY_PATH.test(pathname)) {
		if (req.method !== 'POST') return send(res, 405, 'POST only');
		relayLogin(req, res, pathname, search).catch(() => send(res, 500, 'Relay error'));
		return;
	}
	if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
	serveStatic(res, pathname);
});

server.listen(PORT, HOST, () => {
	console.log(`Fan-game dev server: http://localhost:${PORT}/  (serving ${ROOT})`);
	console.log(`Login relay: /~~<server>/action.php -> ${LOGIN_SERVER}`);
});
