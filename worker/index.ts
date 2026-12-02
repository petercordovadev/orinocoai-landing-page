/**
 * API del formulario de contacto.
 *
 * El Worker sirve el sitio estático desde `./dist` y solo ejecuta este código
 * en `/api/*`. El resto de rutas las resuelve Cloudflare directamente desde
 * los assets, sin invocar el script.
 *
 * Variables y bindings:
 * - `ORINOCO_FORMS_QUEUE`: namespace KV donde se guardan los mensajes (TTL 180 días).
 * - `ADMIN_TOKEN`: secreto para leer la bandeja desde `/api/admin/messages`.
 * - `RESEND_API_KEY`: secreto opcional para enviar aviso por correo vía Resend.
 * - `NOTIFY_EMAIL`: correo opcional de destino (por defecto `hola@orinocoaisolutions.com`).
 * - `FROM_EMAIL`: remitente verificado opcional en Resend (por defecto `Orinoco AI Solutions <notificaciones@orinocoaisolutions.com>`).
 */

interface KVNamespace {
  put(
    key: string,
    value: string,
    options?: { metadata?: Record<string, unknown>; expirationTtl?: number },
  ): Promise<void>;
  get(key: string, type: 'json'): Promise<unknown>;
  list(options?: {
    prefix?: string;
    limit?: number;
    cursor?: string;
  }): Promise<{
    keys: Array<{ name: string }>;
    list_complete?: boolean;
    cursor?: string;
  }>;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

interface Env {
  ORINOCO_FORMS_QUEUE: KVNamespace;
  ADMIN_TOKEN: string;
  RESEND_API_KEY?: string;
  NOTIFY_EMAIL?: string;
  FROM_EMAIL?: string;
}

interface ContactSubmission {
  key: string;
  name: string;
  email: string;
  company: string;
  message: string;
  page: string;
  source: string;
  receivedAt: string;
}

const MAX_BODY_BYTES = 16 * 1024;
const MAX_NAME = 120;
const MAX_EMAIL = 254;
const MAX_COMPANY = 120;
const MAX_MESSAGE = 5000;
const MAX_PAGE = 500;
const MAX_SOURCE = 200;
const RETENTION_SECONDS = 60 * 60 * 24 * 180;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DEFAULT_NOTIFY_EMAIL = 'hola@orinocoaisolutions.com';
const DEFAULT_FROM_EMAIL = 'Orinoco AI Solutions <notificaciones@orinocoaisolutions.com>';
const RESEND_ENDPOINT = 'https://api.resend.com/emails';

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function read(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function sanitizeLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

async function constantTimeEqual(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i]! ^ bytesB[i]!;
  }
  return diff === 0;
}

export default {
  async fetch(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/contacto') {
      return handleContact(request, env, ctx);
    }

    if (url.pathname === '/api/admin/messages') {
      return handleAdmin(request, env);
    }

    return json(404, { ok: false, error: 'not-found' });
  },
};

async function handleContact(
  request: Request,
  env: Env,
  ctx?: ExecutionContext,
): Promise<Response> {
  if (request.method !== 'POST') return json(405, { ok: false, error: 'method' });

  const contentType = (request.headers.get('Content-Type') ?? '').toLowerCase();
  if (!contentType.startsWith('application/json')) {
    return json(415, { ok: false, error: 'content-type' });
  }

  const contentLength = Number(request.headers.get('Content-Length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return json(413, { ok: false, error: 'too-large' });
  }

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return json(413, { ok: false, error: 'too-large' });
  }

  let data: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return json(400, { ok: false, error: 'json' });
    }
    data = parsed as Record<string, unknown>;
  } catch {
    return json(400, { ok: false, error: 'json' });
  }

  // Honeypot: los bots que rellenan todo reciben un falso éxito.
  if (read(data.website) !== '') return json(200, { ok: true });

  const name = read(data.name);
  const email = read(data.email);
  const company = read(data.company);
  const message = read(data.message);
  const page = read(data.page).slice(0, MAX_PAGE);
  const source = read(data.source).slice(0, MAX_SOURCE);

  if (name.length < 2 || name.length > MAX_NAME) {
    return json(400, { ok: false, field: 'name' });
  }
  if (email.length > MAX_EMAIL || !EMAIL_PATTERN.test(email)) {
    return json(400, { ok: false, field: 'email' });
  }
  if (message.length < 20 || message.length > MAX_MESSAGE) {
    return json(400, { ok: false, field: 'message' });
  }
  if (company.length > MAX_COMPANY) {
    return json(400, { ok: false, field: 'company' });
  }
  if (data.privacy !== true) {
    return json(400, { ok: false, field: 'privacy' });
  }

  const nowMs = Date.now();
  const receivedAt = new Date(nowMs).toISOString();
  const reverseTs = String(Math.max(0, 9999999999999 - nowMs)).padStart(13, '0');
  const key = `contact/${reverseTs}/${crypto.randomUUID()}`;

  try {
    await env.ORINOCO_FORMS_QUEUE.put(
      key,
      JSON.stringify({ name, email, company, message, page, source, receivedAt }),
      {
        metadata: { name, email, receivedAt },
        expirationTtl: RETENTION_SECONDS,
      },
    );
  } catch (error) {
    console.error('KV put failed:', error);
    return json(503, { ok: false, error: 'storage' });
  }

  const submission: ContactSubmission = {
    key,
    name,
    email,
    company,
    message,
    page,
    source,
    receivedAt,
  };

  if (ctx?.waitUntil) {
    ctx.waitUntil(sendNotificationEmail(env, submission));
  } else {
    await sendNotificationEmail(env, submission);
  }

  return json(200, { ok: true });
}

async function sendNotificationEmail(env: Env, submission: ContactSubmission): Promise<void> {
  const apiKey = read(env.RESEND_API_KEY);
  if (!apiKey) return;

  const to = read(env.NOTIFY_EMAIL) || DEFAULT_NOTIFY_EMAIL;
  const from = read(env.FROM_EMAIL) || DEFAULT_FROM_EMAIL;
  const subjectName = submission.name.replace(/[\r\n]+/g, ' ').trim();
  const subjectCompany = submission.company
    ? ` (${submission.company.replace(/[\r\n]+/g, ' ').trim()})`
    : '';

  const textLines = [
    `Nuevo mensaje desde el formulario de Orinoco AI Solutions`,
    ``,
    `Nombre: ${sanitizeLine(submission.name)}`,
    `Correo: ${sanitizeLine(submission.email)}`,
    `Empresa: ${sanitizeLine(submission.company) || 'No indicada'}`,
    `Fecha (UTC): ${submission.receivedAt}`,
    `Página: ${sanitizeLine(submission.page) || 'No indicada'}`,
    `Origen: ${sanitizeLine(submission.source) || 'No indicado'}`,
    `Clave KV: ${submission.key}`,
    ``,
    `Mensaje:`,
    submission.message,
  ];

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: submission.email,
        subject: `Nuevo contacto: ${subjectName}${subjectCompany}`,
        text: textLines.join('\n'),
      }),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      console.error(`Resend notification error (${response.status}): ${details.slice(0, 300)}`);
    }
  } catch (error) {
    console.error('Resend notification exception:', error);
  }
}

async function handleAdmin(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'GET') return json(405, { ok: false, error: 'method' });

  const authorization = request.headers.get('Authorization') ?? '';
  const authorized =
    Boolean(env.ADMIN_TOKEN) && (await constantTimeEqual(authorization, `Bearer ${env.ADMIN_TOKEN}`));
  if (!authorized) {
    return json(401, { ok: false, error: 'unauthorized' });
  }

  const url = new URL(request.url);
  const requested = Number(url.searchParams.get('limit') ?? '25');
  const limit = Number.isFinite(requested)
    ? Math.min(Math.max(Math.trunc(requested), 1), 100)
    : 25;
  const cursor = url.searchParams.get('cursor') ?? undefined;

  const list = await env.ORINOCO_FORMS_QUEUE.list({ prefix: 'contact/', limit, cursor });
  const items = await Promise.all(
    list.keys.map(async (entry) => {
      const value = (await env.ORINOCO_FORMS_QUEUE.get(entry.name, 'json')) as Record<
        string,
        unknown
      > | null;
      return { key: entry.name, ...(value ?? {}) };
    }),
  );

  return json(200, {
    ok: true,
    count: items.length,
    cursor: list.cursor ?? null,
    listComplete: list.list_complete ?? true,
    items,
  });
}
