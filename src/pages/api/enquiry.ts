import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

/**
 * Enquiry form endpoint.
 *
 * Runs on Cloudflare Workers (prerender = false) and sends the message with
 * Cloudflare Email Service's `EMAIL` send binding, configured in
 * cloudflare.config.ts. See README.md for the one-off Email Service setup.
 */
export const prerender = false;

const FALLBACK_TO = 'info@lightjuice.co.uk';
// Must be on the domain onboarded to Cloudflare Email Service.
const FALLBACK_FROM = 'website@lightjuice.uk';

interface EmailAddress {
  email: string;
  name?: string;
}

interface SendEmail {
  send(message: {
    to: string | EmailAddress;
    from: string | EmailAddress;
    replyTo?: string | EmailAddress;
    subject: string;
    text: string;
    html: string;
  }): Promise<{ messageId: string }>;
}

interface Bindings {
  EMAIL?: SendEmail;
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
}

const LIMITS = {
  name: 100,
  email: 254,
  phone: 40,
  need: 100,
  message: 5000,
} as const;

function field(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

async function readFields(request: Request): Promise<Record<string, unknown>> {
  const type = request.headers.get('content-type') ?? '';

  if (type.includes('application/json')) {
    const data = await request.json().catch(() => null);
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  }

  const data = await request.formData().catch(() => null);
  return data ? (Object.fromEntries(data.entries()) as Record<string, unknown>) : {};
}

function isJsonRequest(request: Request): boolean {
  return (
    (request.headers.get('content-type') ?? '').includes('application/json') ||
    (request.headers.get('accept') ?? '').includes('application/json')
  );
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

/** Bounce a non-JavaScript form submission back to the page it came from. */
function formRedirect(request: Request, state: 'sent' | 'error'): Response {
  let path = '/contact/';

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      const from = new URL(referer);
      if (from.origin === new URL(request.url).origin) path = from.pathname;
    } catch {
      // Ignore a malformed referer and keep the default.
    }
  }

  const target = new URL(path, request.url);
  target.searchParams.set('sent', state === 'sent' ? '1' : '0');
  target.hash = 'enquiry';

  return new Response(null, {
    status: 303,
    headers: { location: `${target.pathname}${target.search}${target.hash}` },
  });
}

export const POST: APIRoute = async ({ request }) => {
  const json = isJsonRequest(request);
  const fields = await readFields(request);

  const name = field(fields.name, LIMITS.name);
  const email = field(fields.email, LIMITS.email);
  const phone = field(fields.phone, LIMITS.phone);
  const need = field(fields.need, LIMITS.need);
  const message = field(fields.message, LIMITS.message);
  const honeypot = field(fields.company, 100);

  const fail = (status: number, error: string) =>
    json ? jsonResponse({ ok: false, error }, status) : formRedirect(request, 'error');

  // Bots fill every field they find; real visitors never see this one.
  if (honeypot) {
    return json ? jsonResponse({ ok: true }) : formRedirect(request, 'sent');
  }

  if (!name || !email || !message) {
    return fail(400, 'Please add your name, email and a short message.');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail(400, 'That email address does not look quite right.');
  }

  const bindings = env as unknown as Bindings;
  if (!bindings.EMAIL) {
    console.error('Enquiry form: the EMAIL binding is missing from cloudflare.config.ts');
    return fail(500, 'The form is not connected yet — please email or call instead.');
  }

  const to = bindings.CONTACT_TO || FALLBACK_TO;
  const from = bindings.CONTACT_FROM || FALLBACK_FROM;

  const lines = [
    `Name: ${name}`,
    `Email: ${email}`,
    phone ? `Phone: ${phone}` : null,
    need ? `Needs: ${need}` : null,
    '',
    message,
    '',
    `Sent from ${request.headers.get('referer') || 'the LightJuice website'}`,
  ].filter((line): line is string => line !== null);

  const html = `
    <h2 style="font-family:system-ui,sans-serif">New website enquiry</h2>
    <p><strong>Name:</strong> ${escapeHtml(name)}<br>
    <strong>Email:</strong> ${escapeHtml(email)}${phone ? `<br><strong>Phone:</strong> ${escapeHtml(phone)}` : ''}${need ? `<br><strong>Needs:</strong> ${escapeHtml(need)}` : ''}</p>
    <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
    <p style="color:#666;font-size:13px">Sent from the LightJuice website contact form.</p>
  `.trim();

  try {
    await bindings.EMAIL.send({
      to,
      from: { email: from, name: 'LightJuice website' },
      replyTo: { email, name },
      subject: `Website enquiry from ${name}`,
      text: lines.join('\n'),
      html,
    });
  } catch (error) {
    console.error('Enquiry form: Cloudflare Email Service send failed', error);
    return fail(502, 'Sorry, that message could not be sent. Please email info@lightjuice.co.uk or call 07984 204687.');
  }

  return json ? jsonResponse({ ok: true }) : formRedirect(request, 'sent');
};
