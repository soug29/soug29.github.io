import { sendNotification } from './notify';
import { validateContact } from './validate';

const CONTACT_PATH = '/api/contact';
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const MAX_BODY_CHARS = 10_000;
const RATE_LIMIT_MAX = 3;
const RATE_LIMIT_WINDOW_MINUTES = 10;
const GENERIC_ERROR = "Your message wasn't sent. Please try again, or email me directly.";

function parseOrigins(value: string): string[] {
    return value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
}

function corsHeaders(origin: string | null): Record<string, string> {
    return origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};
}

function json(body: unknown, status: number, origin: string | null, headers: Record<string, string> = {}): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...corsHeaders(origin), ...headers }
    });
}

async function sha256Hex(value: string): Promise<string> {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function verifyTurnstile(token: unknown, ip: string, secret: string): Promise<boolean> {
    if (typeof token !== 'string' || !token || token.length > 2048) {
        return false;
    }
    const response = await fetch(TURNSTILE_VERIFY_URL, {
        method: 'POST',
        body: new URLSearchParams({ secret, response: token, remoteip: ip })
    });
    const outcome = await response.json<{ success: boolean; 'error-codes'?: string[] }>();
    if (!outcome.success) {
        console.warn('Turnstile rejected a submission', outcome['error-codes']);
    }
    return outcome.success;
}

async function handleContact(request: Request, env: Env, ctx: ExecutionContext, origin: string): Promise<Response> {
    if (!(request.headers.get('Content-Type') ?? '').includes('application/json')) {
        return json({ error: 'Send the form as JSON.' }, 415, origin);
    }

    const raw = await request.text();
    if (raw.length > MAX_BODY_CHARS) {
        return json({ error: 'That message is too long.' }, 413, origin);
    }

    let body: unknown;
    try {
        body = JSON.parse(raw);
    } catch {
        return json({ error: GENERIC_ERROR }, 400, origin);
    }

    // Honeypot filled in: pretend it worked so bots don't learn to skip the field.
    const website = (body as { website?: unknown } | null)?.website;
    if (typeof website === 'string' && website.trim()) {
        return json({ ok: true }, 201, origin);
    }

    const result = validateContact(body);
    if (!result.ok) {
        return json({ error: 'Please fix the highlighted fields.', fieldErrors: result.fieldErrors }, 422, origin);
    }

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const token = (body as { turnstileToken?: unknown }).turnstileToken;
    if (!(await verifyTurnstile(token, ip, env.TURNSTILE_SECRET))) {
        return json({ error: "We couldn't confirm you're human. Please try again." }, 403, origin);
    }

    const ipHash = await sha256Hex(`${env.IP_SALT}:${ip}`);

    const recent = await env.DB.prepare(
        "SELECT COUNT(*) AS count FROM contact_messages WHERE ip_hash = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?)"
    )
        .bind(ipHash, `-${RATE_LIMIT_WINDOW_MINUTES} minutes`)
        .first<{ count: number }>();
    if ((recent?.count ?? 0) >= RATE_LIMIT_MAX) {
        return json(
            { error: "You've sent a few messages already. Please try again in a little while." },
            429,
            origin,
            { 'Retry-After': String(RATE_LIMIT_WINDOW_MINUTES * 60) }
        );
    }

    const { name, email, reason, message } = result.data;
    const row = await env.DB.prepare(
        'INSERT INTO contact_messages (name, email, reason, message, ip_hash) VALUES (?, ?, ?, ?, ?) RETURNING id'
    )
        .bind(name, email, reason, message, ipHash)
        .first<{ id: number }>();

    // The message is already saved, so a failed email must not fail the request; send it after responding.
    ctx.waitUntil(sendNotification(env, result.data, row?.id).catch((error) => console.error('Email notification failed', error)));

    return json({ ok: true, id: row?.id }, 201, origin);
}

export default {
    async fetch(request, env, ctx): Promise<Response> {
        const url = new URL(request.url);
        const requestOrigin = request.headers.get('Origin');
        const origin = requestOrigin && parseOrigins(env.ALLOWED_ORIGINS).includes(requestOrigin) ? requestOrigin : null;

        if (url.pathname !== CONTACT_PATH) {
            return json({ error: 'Not found.' }, 404, origin);
        }

        // Browsers only call from allowed sites; this also blocks other websites from embedding the form.
        if (!origin) {
            return json({ error: 'Origin not allowed.' }, 403, null);
        }

        if (request.method === 'OPTIONS') {
            return new Response(null, {
                status: 204,
                headers: {
                    ...corsHeaders(origin),
                    'Access-Control-Allow-Methods': 'POST, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type',
                    'Access-Control-Max-Age': '86400'
                }
            });
        }

        if (request.method !== 'POST') {
            return json({ error: 'Method not allowed.' }, 405, origin, { Allow: 'POST, OPTIONS' });
        }

        if (!env.IP_SALT || !env.TURNSTILE_SECRET) {
            console.error('IP_SALT or TURNSTILE_SECRET secret is not set');
            return json({ error: GENERIC_ERROR }, 500, origin);
        }

        try {
            return await handleContact(request, env, ctx, origin);
        } catch (error) {
            console.error('Contact request failed', error);
            return json({ error: GENERIC_ERROR }, 500, origin);
        }
    }
} satisfies ExportedHandler<Env>;
