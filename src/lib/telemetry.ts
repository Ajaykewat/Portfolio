import {
  getFirebaseAnalytics,
  getFirebasePerformance,
  getFirestoreClient,
  isFirebaseConfigured,
} from './firebase';

export interface InquiryRecord {
  name: string;
  email: string;
  topic: string;
  message: string;
  sourcePage?: string;
}

export interface CrashPayload {
  kind: 'error' | 'unhandledrejection';
  message: string;
  stack?: string;
  source?: string;
  line?: number;
  col?: number;
}

const MAX_CRASHES_PER_SESSION = 5;
const reportedCrashKeys = new Set<string>();
let crashCount = 0;
let telemetryBooted = false;

function clip(value: string, max: number): string {
  const trimmed = value.trim();
  return trimmed.length > max ? trimmed.slice(0, max) : trimmed;
}

/**
 * Log a custom analytics event safely (no-op if Firebase isn't configured yet).
 */
export async function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): Promise<void> {
  try {
    const analytics = await getFirebaseAnalytics();
    if (!analytics) return;
    const { logEvent } = await import('firebase/analytics');
    logEvent(analytics, eventName, params);
  } catch {
    // Never interrupt UX if analytics is blocked by an ad blocker
  }
}

/**
 * Persist a validated lead submission into the write-only encrypted Firestore `inquiries` collection.
 */
export async function saveInquiryToFirestore(input: InquiryRecord): Promise<boolean> {
  try {
    const client = await getFirestoreClient();
    if (!client) return false;

    const { db, addDoc, collection, serverTimestamp } = client;
    const docData: Record<string, unknown> = {
      name: clip(input.name, 120),
      email: clip(input.email, 254),
      topic: clip(input.topic, 120),
      message: clip(input.message, 5000),
      sourcePage: clip(input.sourcePage || window.location.pathname || '/contact', 200),
      createdAt: serverTimestamp(),
    };

    if (typeof navigator !== 'undefined' && navigator.userAgent) {
      docData.userAgent = clip(navigator.userAgent, 300);
    }

    await addDoc(collection(db, 'inquiries'), docData);
    await trackEvent('project_brief_submitted', {
      topic: clip(input.topic, 80),
      source_page: clip(window.location.pathname || '/contact', 100),
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Record an uncaught browser crash to Firebase Analytics + Firestore `web_crashes` collection.
 * 100% Free on Firebase Spark plan (deduplicated & rate-limited per session).
 */
export async function reportWebCrash(payload: CrashPayload): Promise<void> {
  if (crashCount >= MAX_CRASHES_PER_SESSION) return;

  const message = clip(payload.message || 'Unknown client error', 1000);
  const pagePath = clip(window.location.pathname || '/', 300);
  const dedupeKey = `${payload.kind}:${pagePath}:${message.slice(0, 120)}`;
  if (reportedCrashKeys.has(dedupeKey)) return;

  reportedCrashKeys.add(dedupeKey);
  crashCount += 1;

  // 1. Log to Firebase Analytics (Events -> exception & web_crash)
  await trackEvent('exception', {
    description: clip(`${payload.kind}: ${message}`, 150),
    fatal: false,
  });
  await trackEvent('web_crash', {
    kind: payload.kind,
    page_path: pagePath,
    message: clip(message, 100),
  });

  // 2. Store detailed crash diagnostics in Firestore `web_crashes`
  try {
    const client = await getFirestoreClient();
    if (!client) return;

    const { db, addDoc, collection, serverTimestamp } = client;
    const crashDoc: Record<string, unknown> = {
      kind: payload.kind,
      message,
      pagePath,
      createdAt: serverTimestamp(),
    };

    if (payload.stack) crashDoc.stack = clip(payload.stack, 4000);
    if (payload.source) crashDoc.source = clip(payload.source, 300);
    if (
      typeof payload.line === 'number' &&
      Number.isInteger(payload.line) &&
      payload.line >= 0 &&
      payload.line <= 1000000
    ) {
      crashDoc.line = payload.line;
    }
    if (
      typeof payload.col === 'number' &&
      Number.isInteger(payload.col) &&
      payload.col >= 0 &&
      payload.col <= 1000000
    ) {
      crashDoc.col = payload.col;
    }
    if (typeof navigator !== 'undefined' && navigator.userAgent) {
      crashDoc.userAgent = clip(navigator.userAgent, 300);
    }
    if (typeof window !== 'undefined') {
      crashDoc.viewport = clip(`${window.innerWidth}x${window.innerHeight}`, 40);
    }

    await addDoc(collection(db, 'web_crashes'), crashDoc);
  } catch {
    // Ignore storage failures during error handling to avoid recursive loops
  }
}

/**
 * Boot 100% Free Firebase Spark Services: Analytics + Performance Monitoring + Web Crash Monitor.
 */
export function initFirebaseTelemetry(): void {
  if (typeof window === 'undefined' || telemetryBooted) return;
  telemetryBooted = true;

  // Expose safe bridge for inline page scripts (Contact form, Scope Estimator, Modals)
  (window as unknown as Record<string, unknown>).__bwaTelemetry = {
    isConfigured: isFirebaseConfigured,
    trackEvent,
    saveInquiryToFirestore,
    reportWebCrash,
  };

  const isLocal =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  if (!isFirebaseConfigured() || isLocal) return;

  // 1. Firebase Performance Monitoring (Free — FCP, page load times, HTTPS latency)
  void getFirebasePerformance();

  // 2. Firebase Analytics (Free — visitors, countries/cities, pages, events)
  void trackEvent('page_view', {
    page_path: window.location.pathname,
    page_title: document.title,
  });

  // 3. Free Browser Crash Reporting -> Analytics + Firestore `web_crashes`
  window.addEventListener('error', (event) => {
    void reportWebCrash({
      kind: 'error',
      message: event.message || String(event.error || 'Uncaught script error'),
      stack: event.error instanceof Error ? event.error.stack : undefined,
      source: event.filename || undefined,
      line: typeof event.lineno === 'number' ? event.lineno : undefined,
      col: typeof event.colno === 'number' ? event.colno : undefined,
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
          ? reason
          : 'Unhandled promise rejection';
    void reportWebCrash({
      kind: 'unhandledrejection',
      message: msg,
      stack: reason instanceof Error ? reason.stack : undefined,
    });
  });
}
