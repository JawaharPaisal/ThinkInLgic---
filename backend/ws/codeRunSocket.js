/**
 * WebSocket bridge: browser xterm.js ↔ Docker / native process stdin & stdout.
 */
const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { createInteractiveSession } = require('../services/interactiveCodeRunner');

const WS_PATH = '/api/ws/code-run';

function verifyToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

async function loadUser(decoded) {
  if (!decoded?.userId) return null;
  let user = await User.findOne({ userId: decoded.userId });
  if (!user) user = await User.findById(decoded.userId);
  if (!user || user.status !== 'active') return null;
  return user;
}

function send(ws, obj) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(obj));
  }
}

/**
 * @param {import('http').Server} server
 */
function attachCodeRunWebSocket(server) {
  const wss = new WebSocket.Server({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    try {
      const host = req.headers.host || 'localhost';
      const url = new URL(req.url || '', `http://${host}`);
      if (url.pathname !== WS_PATH) {
        socket.destroy();
        return;
      }
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws) => {
    let session = null;
    let started = false;

    const cleanup = () => {
      if (session) {
        try {
          session.dispose();
        } catch { /* ignore */ }
        session = null;
      }
    };

    ws.on('message', async (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }

      if (msg.type === 'ping') {
        send(ws, { type: 'pong' });
        return;
      }

      if (msg.type === 'start') {
        if (started) {
          send(ws, { type: 'error', message: 'Session already started' });
          return;
        }

        const decoded = verifyToken(msg.token);
        if (!decoded) {
          send(ws, { type: 'error', message: 'Invalid or missing token' });
          ws.close();
          return;
        }

        const user = await loadUser(decoded);
        if (!user) {
          send(ws, { type: 'error', message: 'User not found or inactive' });
          ws.close();
          return;
        }

        const { language, code, mode = 'interactive', stdin: initialStdin = '' } = msg;
        if (!code || !language) {
          send(ws, { type: 'error', message: 'code and language are required' });
          return;
        }

        started = true;

        const normalizeLanguage = (lang) => {
          const n = String(lang || '').toLowerCase();
          if (n === 'javascript' || n === 'js') return 'JavaScript';
          if (n === 'python' || n === 'py') return 'Python';
          if (n === 'java') return 'Java';
          if (n === 'c++' || n === 'cpp') return 'C++';
          if (n === 'c') return 'C';
          return lang;
        };

        const lang = normalizeLanguage(language);

        try {
          session = await createInteractiveSession({
            language: lang,
            code,
            mode: mode === 'batch' ? 'batch' : 'interactive',
            initialStdin: typeof initialStdin === 'string' ? initialStdin : '',
            timeLimitSeconds: Math.min(Number(msg.timeLimitSeconds) || 120, 600),
            memoryLimitMb: Math.min(Number(msg.memoryLimitMb) || 256, 512),
            onStdout: (chunk) => {
              const data = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
              send(ws, { type: 'stdout', data });
            },
            onStderr: (chunk) => {
              const data = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
              send(ws, { type: 'stderr', data });
            },
            onExit: (code) => {
              send(ws, { type: 'exit', code });
              session = null;
              ws.close();
            },
            onSpawnError: (err) => {
              send(ws, { type: 'error', message: err.message || 'Failed to start process' });
              session = null;
              ws.close();
            },
          });
        } catch (err) {
          send(ws, { type: 'error', message: err.message || 'Failed to start process' });
          started = false;
          return;
        }

        if (session) {
          send(ws, { type: 'ready' });
        } else {
          started = false;
        }
        return;
      }

      if (msg.type === 'stdin') {
        if (!session || typeof msg.data !== 'string') return;
        session.writeStdin(msg.data);
        return;
      }

      if (msg.type === 'stdin_end') {
        if (session) session.endStdin();
        return;
      }

      if (msg.type === 'kill') {
        if (session) session.kill();
        return;
      }
    });

    ws.on('close', cleanup);
    ws.on('error', cleanup);
  });
}

module.exports = { attachCodeRunWebSocket, WS_PATH };
