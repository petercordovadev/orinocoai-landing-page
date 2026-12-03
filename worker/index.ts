/**
 * API del formulario de contacto.
 *
 * El Worker sirve el sitio estático desde `./dist` y solo ejecuta este código
 * en `/api/*`. El resto de rutas las resuelve Cloudflare directamente desde
 * los assets, sin invocar el script.
 *
 * Variables y bindings:
 * - `ORINOCO_FORMS_QUEUE`: namespace KV donde se guardan los mensajes (TTL 180 días).
 * - `CONTACT_RATE_LIMITER`: binding nativo `ratelimits` opcional (5 req / 60 s por IP).
 * - `ADMIN_TOKEN`: secreto para consultar o suprimir mensajes desde `/api/admin/messages`.
 * - `TURNSTILE_SECRET_KEY`: secreto opcional para verificar tokens de Cloudflare Turnstile.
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
  delete(key: string): Promise<void>;
  list(options?: {
    prefix?: string;
    limit?: number;
    cursor?: string;
  }): Promise<{
    keys: Array<{ name: string; metadata?: Record<string, unknown> }>;
    list_complete?: boolean;
    cursor?: string;
  }>;
}

interface RateLimit {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

export interface Env {
  ORINOCO_FORMS_QUEUE: KVNamespace;
  ADMIN_TOKEN: string;
  CONTACT_RATE_LIMITER?: RateLimit;
  TURNSTILE_SECRET_KEY?: string;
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

interface TurnstileVerifyResponse {
  success?: boolean;
  'error-codes'?: string[];
}

const CONTACT_KEY_PREFIX = 'contact/';
const MAX_BODY_BYTES = 16 * 1024;
const MAX_NAME = 120;
const MAX_EMAIL = 254;
const MAX_COMPANY = 120;
const MAX_MESSAGE = 5000;
const MAX_PAGE = 500;
const MAX_SOURCE = 200;
const MAX_TURNSTILE_TOKEN = 2048;
const RETENTION_SECONDS = 60 * 60 * 24 * 180;
const RATE_LIMIT_RETRY_AFTER = '60';
const TURNSTILE_TIMEOUT_MS = 5000;
const MAX_DELETE_LIST_PAGES = 100;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CONTROL_CHARS_PATTERN = /[\x00-\x1f\x7f]/;
const DEFAULT_NOTIFY_EMAIL = 'hola@orinocoaisolutions.com';
const DEFAULT_FROM_EMAIL = 'Orinoco AI Solutions <notificaciones@orinocoaisolutions.com>';
const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const TURNSTILE_VERIFY_ENDPOINT = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

function json(
  status: number,
  body: unknown,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function read(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function sanitizeLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function isValidContactKey(key: string): boolean {
  return (
    key.startsWith(CONTACT_KEY_PREFIX) &&
    key.length > CONTACT_KEY_PREFIX.length &&
    !CONTROL_CHARS_PATTERN.test(key)
  );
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

async function verifyTurnstileToken(
  secret: string,
  token: string,
  remoteIp: string,
): Promise<'ok' | 'invalid' | 'unavailable'> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TURNSTILE_TIMEOUT_MS);

  try {
    const payload: Record<string, string> = {
      secret,
      response: token,
    };
    if (remoteIp && remoteIp !== 'unknown') {
      payload.remoteip = remoteIp;
    }

    const response = await fetch(TURNSTILE_VERIFY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      console.error(`Turnstile siteverify HTTP error (${response.status})`);
      return 'unavailable';
    }

    const result = (await response.json()) as TurnstileVerifyResponse;
    return result.success === true ? 'ok' : 'invalid';
  } catch (error) {
    console.error('Turnstile siteverify exception:', error);
    return 'unavailable';
  } finally {
    clearTimeout(timeout);
  }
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

  const clientIp = read(request.headers.get('CF-Connecting-IP')) || 'unknown';

  if (env.CONTACT_RATE_LIMITER) {
    const { success } = await env.CONTACT_RATE_LIMITER.limit({ key: clientIp });
    if (!success) {
      return json(
        429,
        {
          ok: false,
          error: 'Demasiados intentos en poco tiempo. Espera un minuto e inténtalo de nuevo.',
          code: 'RATE_LIMITED',
        },
        { 'Retry-After': RATE_LIMIT_RETRY_AFTER },
      );
    }
  }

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
    return json(400, {
      ok: false,
      field: 'name',
      error: `Escribe tu nombre (entre 2 y ${MAX_NAME} caracteres).`,
    });
  }
  if (email.length > MAX_EMAIL || !EMAIL_PATTERN.test(email)) {
    return json(400, {
      ok: false,
      field: 'email',
      error: 'Escribe un correo válido, por ejemplo nombre@dominio.com.',
    });
  }
  if (company.length > MAX_COMPANY) {
    return json(400, {
      ok: false,
      field: 'company',
      error: `El nombre de la empresa no puede superar los ${MAX_COMPANY} caracteres.`,
    });
  }
  if (message.length < 20 || message.length > MAX_MESSAGE) {
    return json(400, {
      ok: false,
      field: 'message',
      error: `El mensaje debe tener entre 20 y ${MAX_MESSAGE} caracteres.`,
    });
  }
  if (data.privacy !== true) {
    return json(400, {
      ok: false,
      field: 'privacy',
      error: 'Necesito tu aceptación para poder responderte.',
    });
  }

  const turnstileSecret = read(env.TURNSTILE_SECRET_KEY);
  if (turnstileSecret) {
    const turnstileToken = read(data.turnstileToken);
    if (!turnstileToken || turnstileToken.length > MAX_TURNSTILE_TOKEN) {
      return json(400, {
        ok: false,
        field: 'turnstile',
        error: 'Completa la verificación de seguridad antes de enviar.',
        code: 'TURNSTILE_REQUIRED',
      });
    }

    const verification = await verifyTurnstileToken(turnstileSecret, turnstileToken, clientIp);
    if (verification === 'invalid') {
      return json(400, {
        ok: false,
        field: 'turnstile',
        error: 'La verificación de seguridad no es válida o expiró. Inténtalo de nuevo.',
        code: 'TURNSTILE_FAILED',
      });
    }
    if (verification === 'unavailable') {
      return json(503, {
        ok: false,
        error: 'No pudimos completar la verificación de seguridad. Inténtalo en unos segundos.',
        code: 'TURNSTILE_UNAVAILABLE',
      });
    }
  }

  const nowMs = Date.now();
  const receivedAt = new Date(nowMs).toISOString();
  const reverseTs = String(Math.max(0, 9999999999999 - nowMs)).padStart(13, '0');
  const key = `${CONTACT_KEY_PREFIX}${reverseTs}/${crypto.randomUUID()}`;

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
  const subjectName = sanitizeLine(submission.name);
  const subjectCompany = submission.company ? ` (${sanitizeLine(submission.company)})` : '';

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
  if (request.method !== 'GET' && request.method !== 'DELETE') {
    return json(405, { ok: false, error: 'method' });
  }

  const authorization = request.headers.get('Authorization') ?? '';
  const authorized =
    Boolean(env.ADMIN_TOKEN) && (await constantTimeEqual(authorization, `Bearer ${env.ADMIN_TOKEN}`));
  if (!authorized) {
    return json(401, { ok: false, error: 'unauthorized' });
  }

  if (request.method === 'DELETE') {
    return handleAdminDelete(request, env);
  }

  const url = new URL(request.url);
  const requested = Number(url.searchParams.get('limit') ?? '25');
  const limit = Number.isFinite(requested)
    ? Math.min(Math.max(Math.trunc(requested), 1), 100)
    : 25;
  const cursor = url.searchParams.get('cursor') ?? undefined;

  try {
    const list = await env.ORINOCO_FORMS_QUEUE.list({
      prefix: CONTACT_KEY_PREFIX,
      limit,
      cursor,
    });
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
  } catch (error) {
    console.error('KV list/get failed:', error);
    return json(503, { ok: false, error: 'storage' });
  }
}

async function handleAdminDelete(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const keyParam = read(url.searchParams.get('key'));
  const emailParam = read(url.searchParams.get('email'));

  if (!keyParam && !emailParam) {
    return json(400, { ok: false, error: 'missing-filter' });
  }
  if (keyParam && emailParam) {
    return json(400, { ok: false, error: 'ambiguous-filter' });
  }

  try {
    if (keyParam) {
      if (!isValidContactKey(keyParam)) {
        return json(400, { ok: false, error: 'invalid-key' });
      }

      const existing = await env.ORINOCO_FORMS_QUEUE.get(keyParam, 'json');
      if (existing === null) {
        return json(200, { ok: true, deleted: 0, keys: [] });
      }

      await env.ORINOCO_FORMS_QUEUE.delete(keyParam);
      return json(200, { ok: true, deleted: 1, keys: [keyParam] });
    }

    const targetEmail = emailParam.toLowerCase();
    if (targetEmail.length > MAX_EMAIL || !EMAIL_PATTERN.test(targetEmail)) {
      return json(400, { ok: false, error: 'invalid-email' });
    }

    const matchingKeys: string[] = [];
    let cursor: string | undefined;

    for (let page = 0; page < MAX_DELETE_LIST_PAGES; page++) {
      const list = await env.ORINOCO_FORMS_QUEUE.list({
        prefix: CONTACT_KEY_PREFIX,
        limit: 1000,
        cursor,
      });

      for (const entry of list.keys) {
        let entryEmail = read(entry.metadata?.email);
        if (!entryEmail) {
          const record = (await env.ORINOCO_FORMS_QUEUE.get(entry.name, 'json')) as Record<
            string,
            unknown
          > | null;
          entryEmail = read(record?.email);
        }
        if (entryEmail.toLowerCase() === targetEmail) {
          matchingKeys.push(entry.name);
        }
      }

      if (list.list_complete !== false || !list.cursor) {
        break;
      }
      cursor = list.cursor;
    }

    await Promise.all(matchingKeys.map((key) => env.ORINOCO_FORMS_QUEUE.delete(key)));

    return json(200, {
      ok: true,
      deleted: matchingKeys.length,
      keys: matchingKeys,
    });
  } catch (error) {
    console.error('KV delete failed:', error);
    return json(503, { ok: false, error: 'storage' });
  }
}
