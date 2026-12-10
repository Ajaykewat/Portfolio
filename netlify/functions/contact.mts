import type { Config, Context } from '@netlify/functions';
import { Resend } from 'resend';

export const config: Config = {
  path: '/api/contact',
  rateLimit: {
    windowLimit: 5,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
};

export const MAX_BODY_BYTES = 16 * 1024; // 16 KB
export const RATE_LIMIT_MAX_REQUESTS = 5;
export const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute

export const FIELD_LIMITS = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 254,
  subjectMin: 3,
  subjectMax: 150,
  messageMin: 10,
  messageMax: 5000,
} as const;

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HEADER_BREAK_REGEX = /[\r\n]+/g;

export interface ContactPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
  hp_field?: string;
  website?: string;
}

export type FieldErrors = Partial<Record<'name' | 'email' | 'subject' | 'message', string>>;

export interface EmailMessage {
  from: string;
  to: string | string[];
  replyTo: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSendResult {
  id?: string;
  error?: { message?: string; name?: string } | null;
}

export type EmailSender = (email: EmailMessage, apiKey: string) => Promise<EmailSendResult>;

export interface ContactEnv {
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  RESEND_TO_EMAIL?: string;
}

export interface ContactHandlerDeps {
  getEnv?: () => ContactEnv;
  sendEmail?: EmailSender;
  now?: () => number;
  rateLimitStore?: Map<string, number[]>;
}

const defaultRateLimitStore = new Map<string, number[]>();

const BASE_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...BASE_HEADERS,
      ...extraHeaders,
    },
  });
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/`/g, '&#96;');
}

function sanitizeSingleLine(value: string): string {
  return value.replace(CONTROL_CHARS_REGEX, '').replace(HEADER_BREAK_REGEX, ' ').trim();
}

function sanitizeMultiline(value: string): string {
  return value.replace(/\r\n?/g, '\n').replace(CONTROL_CHARS_REGEX, '').trim();
}

export function validateContactInput(raw: Record<string, unknown>): {
  data?: ContactPayload;
  fieldErrors?: FieldErrors;
  isSpam?: boolean;
} {
  const rawHpField = typeof raw.hp_field === 'string' ? raw.hp_field.trim() : '';
  const rawWebsite = typeof raw.website === 'string' ? raw.website.trim() : '';
  const rawBotField = typeof raw['bot-field'] === 'string' ? raw['bot-field'].trim() : '';

  if (rawHpField.length > 0 || rawWebsite.length > 0 || rawBotField.length > 0) {
    return { isSpam: true };
  }

  const fieldErrors: FieldErrors = {};

  const name = typeof raw.name === 'string' ? sanitizeSingleLine(raw.name) : '';
  const email = typeof raw.email === 'string' ? sanitizeSingleLine(raw.email) : '';
  const subject = typeof raw.subject === 'string' ? sanitizeSingleLine(raw.subject) : '';
  const message = typeof raw.message === 'string' ? sanitizeMultiline(raw.message) : '';

  if (!name) {
    fieldErrors.name = 'Please enter your name.';
  } else if (name.length < FIELD_LIMITS.nameMin) {
    fieldErrors.name = `Name must be at least ${FIELD_LIMITS.nameMin} characters.`;
  } else if (name.length > FIELD_LIMITS.nameMax) {
    fieldErrors.name = `Name must be ${FIELD_LIMITS.nameMax} characters or fewer.`;
  }

  if (!email) {
    fieldErrors.email = 'Please enter your email address.';
  } else if (email.length > FIELD_LIMITS.emailMax || !EMAIL_REGEX.test(email)) {
    fieldErrors.email = 'Please enter a valid email address.';
  }

  if (!subject) {
    fieldErrors.subject = 'Please enter a subject.';
  } else if (subject.length < FIELD_LIMITS.subjectMin) {
    fieldErrors.subject = `Subject must be at least ${FIELD_LIMITS.subjectMin} characters.`;
  } else if (subject.length > FIELD_LIMITS.subjectMax) {
    fieldErrors.subject = `Subject must be ${FIELD_LIMITS.subjectMax} characters or fewer.`;
  }

  if (!message) {
    fieldErrors.message = 'Please enter a message.';
  } else if (message.length < FIELD_LIMITS.messageMin) {
    fieldErrors.message = `Message must be at least ${FIELD_LIMITS.messageMin} characters.`;
  } else if (message.length > FIELD_LIMITS.messageMax) {
    fieldErrors.message = `Message must be ${FIELD_LIMITS.messageMax} characters or fewer.`;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  return {
    data: { name, email, subject, message },
  };
}

export function buildEmailTemplates(payload: ContactPayload, submittedAtIso: string): {
  subject: string;
  html: string;
  text: string;
} {
  const escapedName = escapeHtml(payload.name);
  const escapedEmail = escapeHtml(payload.email);
  const escapedSubject = escapeHtml(payload.subject);
  const escapedMessageHtml = escapeHtml(payload.message).replace(/\n/g, '<br />');
  const escapedTimestamp = escapeHtml(submittedAtIso);

  const emailSubject = `[Portfolio Contact] ${payload.subject}`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapedSubject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background-color:#0f172a;padding:24px 28px;border-bottom:3px solid #22d3ee;">
                <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#22d3ee;">
                  BuildWithAjay &middot; Portfolio Inquiry
                </p>
                <h1 style="margin:8px 0 0;font-size:20px;line-height:1.35;font-weight:700;color:#f8fafc;">
                  ${escapedSubject}
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:24px;">
                  <tr>
                    <td style="padding:16px 20px;">
                      <p style="margin:0 0 8px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:#64748b;">
                        Sender Details
                      </p>
                      <p style="margin:0 0 4px;font-size:15px;font-weight:600;color:#0f172a;">
                        ${escapedName}
                      </p>
                      <p style="margin:0;font-size:14px;color:#0891b2;">
                        <a href="mailto:${escapedEmail}" style="color:#0891b2;text-decoration:none;">${escapedEmail}</a>
                      </p>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 10px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:#64748b;">
                  Message
                </p>
                <div style="font-size:15px;line-height:1.7;color:#1e293b;white-space:normal;word-break:break-word;">
                  ${escapedMessageHtml}
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px;background-color:#f8fafc;border-top:1px solid #e2e8f0;">
                <p style="margin:0;font-size:12px;line-height:1.5;color:#64748b;">
                  Reply directly to this email to respond to <strong>${escapedName}</strong>.
                </p>
                <p style="margin:4px 0 0;font-size:11px;color:#94a3b8;">
                  Submitted on ${escapedTimestamp}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    'New Portfolio Contact Inquiry',
    '==============================',
    '',
    `From: ${payload.name} <${payload.email}>`,
    `Subject: ${payload.subject}`,
    `Submitted: ${submittedAtIso}`,
    '',
    'Message:',
    '------------------------------',
    payload.message,
    '------------------------------',
    '',
    'Reply directly to this email to respond to the sender.',
  ].join('\n');

  return { subject: emailSubject, html, text };
}

function getClientIp(req: Request, context?: Context): string {
  if (context?.ip && context.ip.trim().length > 0) {
    return context.ip.trim();
  }

  const netlifyIp = req.headers.get('x-nf-client-connection-ip');
  if (netlifyIp && netlifyIp.trim().length > 0) {
    return netlifyIp.trim();
  }

  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim();
    if (firstIp) return firstIp;
  }

  return 'unknown';
}

function checkRateLimit(
  store: Map<string, number[]>,
  ip: string,
  nowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const windowStart = nowMs - RATE_LIMIT_WINDOW_MS;

  if (store.size > 1000) {
    for (const [key, timestamps] of store.entries()) {
      const fresh = timestamps.filter((ts) => ts > windowStart);
      if (fresh.length === 0) {
        store.delete(key);
      } else {
        store.set(key, fresh);
      }
    }
  }

  const existing = (store.get(ip) ?? []).filter((ts) => ts > windowStart);

  if (existing.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldestInWindow = existing[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + RATE_LIMIT_WINDOW_MS - nowMs) / 1000)
    );
    store.set(ip, existing);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  existing.push(nowMs);
  store.set(ip, existing);

  return {
    allowed: true,
    remaining: Math.max(0, RATE_LIMIT_MAX_REQUESTS - existing.length),
    retryAfterSeconds: 0,
  };
}

async function readBodyWithLimit(req: Request, maxBytes: number): Promise<
  | { ok: true; text: string }
  | { ok: false; reason: 'too_large' | 'read_error' }
> {
  const contentLengthHeader = req.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return { ok: false, reason: 'too_large' };
    }
  }

  if (!req.body) {
    try {
      const text = await req.text();
      if (new TextEncoder().encode(text).byteLength > maxBytes) {
        return { ok: false, reason: 'too_large' };
      }
      return { ok: true, text };
    } catch {
      return { ok: false, reason: 'read_error' };
    }
  }

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => {});
          return { ok: false, reason: 'too_large' };
        }
        chunks.push(value);
      }
    }
  } catch {
    return { ok: false, reason: 'read_error' };
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, text: new TextDecoder().decode(merged) };
}

function readDefaultEnv(): ContactEnv {
  const netlifyEnv = (
    globalThis as unknown as { Netlify?: { env?: { get?: (key: string) => string | undefined } } }
  ).Netlify?.env;

  const get = (key: string): string | undefined =>
    netlifyEnv?.get?.(key) ?? process.env[key];

  return {
    RESEND_API_KEY: get('RESEND_API_KEY'),
    RESEND_FROM_EMAIL: get('RESEND_FROM_EMAIL'),
    RESEND_TO_EMAIL: get('RESEND_TO_EMAIL'),
  };
}

async function sendWithResend(email: EmailMessage, apiKey: string): Promise<EmailSendResult> {
  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send({
    from: email.from,
    to: email.to,
    replyTo: email.replyTo,
    subject: email.subject,
    html: email.html,
    text: email.text,
  });

  if (error) {
    return { error: { name: error.name, message: error.message } };
  }

  return { id: data?.id };
}

export function createContactHandler(deps: ContactHandlerDeps = {}) {
  const getEnv = deps.getEnv ?? readDefaultEnv;
  const sendEmail = deps.sendEmail ?? sendWithResend;
  const now = deps.now ?? (() => Date.now());
  const rateLimitStore = deps.rateLimitStore ?? defaultRateLimitStore;

  return async function handleContactRequest(
    req: Request,
    context?: Context
  ): Promise<Response> {
    if (req.method !== 'POST') {
      return jsonResponse(
        405,
        { ok: false, error: 'Method not allowed.' },
        { Allow: 'POST' }
      );
    }

    const clientIp = getClientIp(req, context);
    const rate = checkRateLimit(rateLimitStore, clientIp, now());
    const rateHeaders: Record<string, string> = {
      'X-RateLimit-Limit': String(RATE_LIMIT_MAX_REQUESTS),
      'X-RateLimit-Remaining': String(rate.remaining),
    };

    if (!rate.allowed) {
      return jsonResponse(
        429,
        {
          ok: false,
          error: 'Too many requests. Please wait a minute before sending another message.',
        },
        {
          ...rateHeaders,
          'Retry-After': String(rate.retryAfterSeconds),
        }
      );
    }

    const contentType = req.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return jsonResponse(
        415,
        { ok: false, error: 'Unsupported content type. Expected application/json.' },
        rateHeaders
      );
    }

    const bodyResult = await readBodyWithLimit(req, MAX_BODY_BYTES);
    if (!bodyResult.ok) {
      if (bodyResult.reason === 'too_large') {
        return jsonResponse(
          413,
          { ok: false, error: 'Request payload is too large.' },
          rateHeaders
        );
      }
      return jsonResponse(
        400,
        { ok: false, error: 'Unable to read request body.' },
        rateHeaders
      );
    }

    let parsedBody: unknown;
    try {
      parsedBody = JSON.parse(bodyResult.text);
    } catch {
      return jsonResponse(
        400,
        { ok: false, error: 'Invalid JSON request body.' },
        rateHeaders
      );
    }

    if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
      return jsonResponse(
        400,
        { ok: false, error: 'Invalid request payload.' },
        rateHeaders
      );
    }

    const validation = validateContactInput(parsedBody as Record<string, unknown>);

    // Silently accept honeypot triggers without sending email
    if (validation.isSpam) {
      console.warn('[contact] Honeypot triggered; skipping email delivery.');
      return jsonResponse(
        200,
        {
          ok: true,
          message: "Thanks for reaching out! Your message has been sent and I'll get back to you soon.",
        },
        rateHeaders
      );
    }

    if (validation.fieldErrors || !validation.data) {
      return jsonResponse(
        400,
        {
          ok: false,
          error: 'Please check the form fields and try again.',
          fieldErrors: validation.fieldErrors ?? {},
        },
        rateHeaders
      );
    }

    const env = getEnv();
    const apiKey = env.RESEND_API_KEY?.trim();
    const fromEmail = env.RESEND_FROM_EMAIL?.trim();
    const toEmailRaw = env.RESEND_TO_EMAIL?.trim();

    if (!apiKey || !fromEmail || !toEmailRaw) {
      console.error('[contact] Email service configuration is incomplete.');
      return jsonResponse(
        500,
        {
          ok: false,
          error: 'The contact service is temporarily unavailable. Please try again later.',
        },
        rateHeaders
      );
    }

    const toRecipients = toEmailRaw
      .split(',')
      .map((addr) => addr.trim())
      .filter(Boolean);

    if (toRecipients.length === 0) {
      console.error('[contact] No valid recipient email configured.');
      return jsonResponse(
        500,
        {
          ok: false,
          error: 'The contact service is temporarily unavailable. Please try again later.',
        },
        rateHeaders
      );
    }

    const submittedAtIso = new Date(now()).toISOString();
    const templates = buildEmailTemplates(validation.data, submittedAtIso);

    try {
      const result = await sendEmail(
        {
          from: fromEmail,
          to: toRecipients.length === 1 ? toRecipients[0] : toRecipients,
          replyTo: validation.data.email,
          subject: templates.subject,
          html: templates.html,
          text: templates.text,
        },
        apiKey
      );

      if (result.error) {
        const safeErrMsg = (result.error.message ?? '').replace(/re_[A-Za-z0-9_]+/g, '[redacted]');
        console.error(
          '[contact] Resend API returned an error:',
          result.error.name ?? 'UnknownError',
          safeErrMsg
        );
        return jsonResponse(
          502,
          {
            ok: false,
            error: "We couldn't deliver your message right now. Please try again in a moment.",
          },
          rateHeaders
        );
      }

      return jsonResponse(
        200,
        {
          ok: true,
          message: "Thanks for reaching out! Your message has been sent and I'll get back to you soon.",
        },
        rateHeaders
      );
    } catch (err) {
      console.error(
        '[contact] Unexpected error while sending email:',
        err instanceof Error ? err.name : 'UnknownError'
      );
      return jsonResponse(
        502,
        {
          ok: false,
          error: "We couldn't deliver your message right now. Please try again in a moment.",
        },
        rateHeaders
      );
    }
  };
}

export default createContactHandler();
