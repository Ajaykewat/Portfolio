import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Context } from '@netlify/functions';
import {
  config,
  createContactHandler,
  escapeHtml,
  MAX_BODY_BYTES,
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
  type ContactEnv,
  type EmailMessage,
} from '../netlify/functions/contact.mts';

const TEST_ENV: ContactEnv = {
  RESEND_API_KEY: 're_test_secret_key_never_leak',
  RESEND_FROM_EMAIL: 'Portfolio Contact <contact@example.com>',
  RESEND_TO_EMAIL: 'owner@example.com',
};

function makeRequest(
  body: unknown,
  options: {
    method?: string;
    contentType?: string;
    ip?: string;
    extraHeaders?: Record<string, string>;
  } = {}
): { req: Request; context: Context } {
  const method = options.method ?? 'POST';
  const headers = new Headers(options.extraHeaders);

  if (options.contentType !== '') {
    headers.set('Content-Type', options.contentType ?? 'application/json');
  }

  const init: RequestInit = { method, headers };
  if (method !== 'GET' && method !== 'HEAD' && body !== undefined) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
  }

  const req = new Request('https://example.netlify.app/api/contact', init);
  const context = { ip: options.ip ?? '203.0.113.10' } as Context;
  return { req, context };
}

describe('Netlify contact function configuration', () => {
  it('configures /api/contact path and 5 requests per minute IP rate limiting', () => {
    assert.equal(config.path, '/api/contact');
    assert.ok(config.rateLimit);
    assert.equal(config.rateLimit.windowLimit, 5);
    assert.equal(config.rateLimit.windowSize, 60);
    assert.deepEqual(config.rateLimit.aggregateBy, ['ip', 'domain']);
  });
});

describe('Contact form email handler', () => {
  it('validates and sends email with replyTo, HTML, and plain-text templates', async () => {
    const sentEmails: Array<{ email: EmailMessage; apiKey: string }> = [];
    const handler = createContactHandler({
      getEnv: () => TEST_ENV,
      now: () => Date.parse('2026-12-11T00:00:00.000Z'),
      rateLimitStore: new Map(),
      sendEmail: async (email, apiKey) => {
        sentEmails.push({ email, apiKey });
        return { id: 'email_test_123' };
      },
    });

    const { req, context } = makeRequest({
      name: 'Alex Sharma',
      email: 'alex@company.com',
      subject: 'Build a New Mobile App',
      message: 'We need an iOS & Android app with live order tracking.\nTarget timeline: 6 weeks.',
      hp_field: '',
    });

    const res = await handler(req, context);
    const json = (await res.json()) as { ok: boolean; message: string };

    assert.equal(res.status, 200);
    assert.equal(json.ok, true);
    assert.equal(sentEmails.length, 1);

    const [{ email, apiKey }] = sentEmails;
    assert.equal(apiKey, TEST_ENV.RESEND_API_KEY);
    assert.equal(email.from, TEST_ENV.RESEND_FROM_EMAIL);
    assert.equal(email.to, TEST_ENV.RESEND_TO_EMAIL);
    assert.equal(email.replyTo, 'alex@company.com');
    assert.equal(email.subject, '[Portfolio Contact] Build a New Mobile App');
    assert.match(email.html, /Alex Sharma/);
    assert.match(email.html, /alex@company\.com/);
    assert.match(email.html, /Target timeline: 6 weeks\./);
    assert.match(email.html, /<br \/>/);
    assert.match(email.text, /From: Alex Sharma <alex@company\.com>/);
    assert.match(email.text, /Target timeline: 6 weeks\./);
  });

  it('escapes HTML injection payloads and strips CRLF from single-line headers', async () => {
    const sentEmails: EmailMessage[] = [];
    const handler = createContactHandler({
      getEnv: () => TEST_ENV,
      rateLimitStore: new Map(),
      sendEmail: async (email) => {
        sentEmails.push(email);
        return { id: 'email_xss_1' };
      },
    });

    const { req, context } = makeRequest({
      name: '<b>Hacker</b>\r\nBcc: evil@attacker.com',
      email: 'visitor@example.com',
      subject: 'Hello <script>alert(1)</script>\r\nSubject: Injected',
      message: 'Check <img src=x onerror="alert(\'xss\')"> & `backticks`',
    });

    const res = await handler(req, context);
    assert.equal(res.status, 200);
    assert.equal(sentEmails.length, 1);

    const [email] = sentEmails;
    assert.equal(/[\r\n]/.test(email.subject), false);
    assert.equal(email.html.includes('<script>'), false);
    assert.equal(email.html.includes('<img'), false);
    assert.equal(email.html.includes('<b>Hacker</b>'), false);
    assert.ok(email.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(email.html.includes('&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;'));
    assert.ok(email.html.includes('&#96;backticks&#96;'));
    assert.equal(escapeHtml(`<&>"'\``), '&lt;&amp;&gt;&quot;&#39;&#96;');
  });

  it('rejects missing fields, invalid email format, and out-of-range lengths with 400', async () => {
    let sendCalls = 0;
    const handler = createContactHandler({
      getEnv: () => TEST_ENV,
      rateLimitStore: new Map(),
      sendEmail: async () => {
        sendCalls += 1;
        return { id: 'should_not_send' };
      },
    });

    // Missing all fields
    const emptyRes = await handler(...Object.values(makeRequest({})) as [Request, Context]);
    const emptyJson = (await emptyRes.json()) as {
      ok: boolean;
      fieldErrors: Record<string, string>;
    };
    assert.equal(emptyRes.status, 400);
    assert.equal(emptyJson.ok, false);
    assert.ok(emptyJson.fieldErrors.name);
    assert.ok(emptyJson.fieldErrors.email);
    assert.ok(emptyJson.fieldErrors.subject);
    assert.ok(emptyJson.fieldErrors.message);

    // Invalid email + too-short message
    const invalidRes = await handler(
      ...Object.values(
        makeRequest(
          {
            name: 'A',
            email: 'not-an-email',
            subject: 'Hi',
            message: 'Too short',
          },
          { ip: '203.0.113.11' }
        )
      ) as [Request, Context]
    );
    const invalidJson = (await invalidRes.json()) as {
      ok: boolean;
      fieldErrors: Record<string, string>;
    };
    assert.equal(invalidRes.status, 400);
    assert.match(invalidJson.fieldErrors.name, /at least 2/i);
    assert.match(invalidJson.fieldErrors.email, /valid email/i);
    assert.match(invalidJson.fieldErrors.subject, /at least 3/i);
    assert.match(invalidJson.fieldErrors.message, /at least 10/i);

    // Message exceeding 5000 chars
    const longRes = await handler(
      ...Object.values(
        makeRequest(
          {
            name: 'Valid Name',
            email: 'valid@example.com',
            subject: 'Valid Subject',
            message: 'a'.repeat(5001),
          },
          { ip: '203.0.113.12' }
        )
      ) as [Request, Context]
    );
    const longJson = (await longRes.json()) as {
      ok: boolean;
      fieldErrors: Record<string, string>;
    };
    assert.equal(longRes.status, 400);
    assert.match(longJson.fieldErrors.message, /5000/);
    assert.equal(sendCalls, 0);
  });

  it('silently drops honeypot spam submissions without calling Resend', async () => {
    let sendCalls = 0;
    const handler = createContactHandler({
      getEnv: () => TEST_ENV,
      rateLimitStore: new Map(),
      sendEmail: async () => {
        sendCalls += 1;
        return { id: 'should_not_send' };
      },
    });

    const { req, context } = makeRequest({
      name: 'Spam Bot',
      email: 'bot@spam.example',
      subject: 'Buy cheap backlinks',
      message: 'Click here for instant SEO boosts and miracle results!',
      hp_field: 'https://spam-bot.example',
    });

    const res = await handler(req, context);
    const json = (await res.json()) as { ok: boolean };

    assert.equal(res.status, 200);
    assert.equal(json.ok, true);
    assert.equal(sendCalls, 0);
  });

  it('enforces IP-based rate limit of 5 requests per minute and resets after window', async () => {
    let currentTime = Date.parse('2026-12-11T00:00:00.000Z');
    const handler = createContactHandler({
      getEnv: () => TEST_ENV,
      now: () => currentTime,
      rateLimitStore: new Map(),
      sendEmail: async () => ({ id: 'ok' }),
    });

    const validBody = {
      name: 'Rate Limit User',
      email: 'user@example.com',
      subject: 'Rate limit test',
      message: 'Testing that 5 requests succeed and the 6th is throttled.',
    };

    for (let i = 0; i < RATE_LIMIT_MAX_REQUESTS; i += 1) {
      const { req, context } = makeRequest(validBody, { ip: '198.51.100.42' });
      const res = await handler(req, context);
      assert.equal(res.status, 200);
    }

    // 6th request from same IP within 60 seconds -> 429
    const blocked = makeRequest(validBody, { ip: '198.51.100.42' });
    const blockedRes = await handler(blocked.req, blocked.context);
    const blockedJson = (await blockedRes.json()) as { ok: boolean; error: string };
    assert.equal(blockedRes.status, 429);
    assert.equal(blockedJson.ok, false);
    assert.ok(Number(blockedRes.headers.get('Retry-After')) >= 1);

    // Different IP is unaffected
    const otherIp = makeRequest(validBody, { ip: '198.51.100.99' });
    const otherRes = await handler(otherIp.req, otherIp.context);
    assert.equal(otherRes.status, 200);

    // Advance time past 1-minute window -> original IP allowed again
    currentTime += RATE_LIMIT_WINDOW_MS + 1000;
    const afterWindow = makeRequest(validBody, { ip: '198.51.100.42' });
    const afterRes = await handler(afterWindow.req, afterWindow.context);
    assert.equal(afterRes.status, 200);
  });

  it('rejects oversized payloads (>16KB), non-POST methods, wrong content-type, and malformed JSON', async () => {
    const handler = createContactHandler({
      getEnv: () => TEST_ENV,
      rateLimitStore: new Map(),
      sendEmail: async () => ({ id: 'ok' }),
    });

    // Non-POST
    const getReq = makeRequest(undefined, { method: 'GET', ip: '203.0.113.20' });
    const getRes = await handler(getReq.req, getReq.context);
    assert.equal(getRes.status, 405);
    assert.equal(getRes.headers.get('Allow'), 'POST');

    // Wrong Content-Type
    const plainReq = makeRequest('name=test', {
      contentType: 'text/plain',
      ip: '203.0.113.21',
    });
    const plainRes = await handler(plainReq.req, plainReq.context);
    assert.equal(plainRes.status, 415);

    // Oversized body
    const hugeBody = JSON.stringify({
      name: 'User',
      email: 'user@example.com',
      subject: 'Huge',
      message: 'x'.repeat(MAX_BODY_BYTES + 100),
    });
    const hugeReq = makeRequest(hugeBody, { ip: '203.0.113.22' });
    const hugeRes = await handler(hugeReq.req, hugeReq.context);
    assert.equal(hugeRes.status, 413);

    // Malformed JSON
    const badJsonReq = makeRequest('{not-valid-json', { ip: '203.0.113.23' });
    const badJsonRes = await handler(badJsonReq.req, badJsonReq.context);
    assert.equal(badJsonRes.status, 400);
  });

  it('handles Resend API errors and missing env vars safely without exposing secrets', async () => {
    const validBody = {
      name: 'Alex Sharma',
      email: 'alex@company.com',
      subject: 'Project Inquiry',
      message: 'We want to discuss a mobile app build for Q2.',
    };

    // Resend returns error object
    const apiErrHandler = createContactHandler({
      getEnv: () => TEST_ENV,
      rateLimitStore: new Map(),
      sendEmail: async () => ({
        error: { name: 'validation_error', message: 'Invalid API key re_test_secret_key_never_leak' },
      }),
    });
    const apiErrReq = makeRequest(validBody, { ip: '203.0.113.30' });
    const apiErrRes = await apiErrHandler(apiErrReq.req, apiErrReq.context);
    const apiErrText = await apiErrRes.text();
    assert.equal(apiErrRes.status, 502);
    assert.equal(apiErrText.includes('re_test_secret_key_never_leak'), false);
    assert.equal(apiErrText.includes('validation_error'), false);

    // Resend throws exception
    const throwHandler = createContactHandler({
      getEnv: () => TEST_ENV,
      rateLimitStore: new Map(),
      sendEmail: async () => {
        throw new Error('Internal socket timeout to api.resend.com');
      },
    });
    const throwReq = makeRequest(validBody, { ip: '203.0.113.31' });
    const throwRes = await throwHandler(throwReq.req, throwReq.context);
    const throwText = await throwRes.text();
    assert.equal(throwRes.status, 502);
    assert.equal(throwText.includes('socket timeout'), false);

    // Missing env variables
    const missingEnvHandler = createContactHandler({
      getEnv: () => ({}),
      rateLimitStore: new Map(),
      sendEmail: async () => ({ id: 'never' }),
    });
    const missingEnvReq = makeRequest(validBody, { ip: '203.0.113.32' });
    const missingEnvRes = await missingEnvHandler(missingEnvReq.req, missingEnvReq.context);
    const missingEnvText = await missingEnvRes.text();
    assert.equal(missingEnvRes.status, 500);
    assert.equal(missingEnvText.includes('RESEND_API_KEY'), false);
  });
});
