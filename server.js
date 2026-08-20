const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const nodemailer = require('nodemailer');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8000);
const SUPPORT_EMAIL = 'soportes.flow5ive@gmail.com';
const SMTP_USER = process.env.SMTP_USER || 'no.reply.service.motor@gmail.com';
const SMTP_PASS = process.env.SMTP_PASS || 'mrpb xcyj zleb ceye';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS,
  },
});

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function getContentType(filePath) {
  return mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function resolvePath(requestPath) {
  const safePath = requestPath === '/' ? '/index.html' : requestPath;
  return path.normalize(path.join(ROOT, safePath));
}

function isInsideRoot(filePath) {
  const relative = path.relative(ROOT, filePath);
  return relative && !relative.startsWith('..') && !path.isAbsolute(relative);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e6) {
        reject(new Error('Payload demasiado grande'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

async function handleConsultation(req, res) {
  try {
    const raw = await readBody(req);
    const payload = JSON.parse(raw || '{}');

    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim();
    const whatsapp = String(payload.whatsapp || '').trim();
    const detail = String(payload.detail || '').trim();

    if (!name || !email || !detail) {
      sendJson(res, 400, { ok: false, message: 'Faltan campos obligatorios.' });
      return;
    }

    await transporter.sendMail({
      from: `"FLOW5IVE" <${SMTP_USER}>`,
      to: SUPPORT_EMAIL,
      replyTo: email,
      subject: `Nueva consulta desde FLOW5IVE - ${name}`,
      text: [
        `Nombre: ${name}`,
        `Email: ${email}`,
        `WhatsApp: ${whatsapp || 'No informado'}`,
        '',
        'Detalle:',
        detail,
      ].join('\n'),
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #111;">
          <h2 style="margin: 0 0 16px;">Nueva consulta desde FLOW5IVE</h2>
          <p><strong>Nombre:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p><strong>WhatsApp:</strong> ${escapeHtml(whatsapp || 'No informado')}</p>
          <p><strong>Detalle:</strong></p>
          <p style="white-space: pre-wrap;">${escapeHtml(detail)}</p>
        </div>
      `,
    });

    sendJson(res, 200, { ok: true });
  } catch (error) {
    sendJson(res, 500, { ok: false, message: 'No se pudo enviar la consulta.' });
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const server = http.createServer(async (req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(requestUrl.pathname);

  if (req.method === 'POST' && pathname === '/api/consultation') {
    await handleConsultation(req, res);
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const filePath = resolvePath(pathname);
  if (!isInsideRoot(filePath)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  let targetPath = filePath;
  try {
    const stat = fs.existsSync(targetPath) ? fs.statSync(targetPath) : null;
    if (stat && stat.isDirectory()) {
      targetPath = path.join(targetPath, 'index.html');
    }

    if (!fs.existsSync(targetPath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    res.writeHead(200, { 'Content-Type': getContentType(targetPath) });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(targetPath).pipe(res);
  } catch (error) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal Server Error');
  }
});

server.listen(PORT, () => {
  console.log(`FLOW5IVE running at http://127.0.0.1:${PORT}`);
});
