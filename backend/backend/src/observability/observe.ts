import { randomUUID } from 'node:crypto';
import { createObserveModule } from '@nestjs/observe';

const REQUEST_ID = /^[A-Za-z0-9._-]{8,128}$/;

export const { ObserveModule, ObserveInstrument } = createObserveModule({
  // Reuse a well-formed incoming x-request-id, otherwise create one.
  traceIdGenerator: (req) => {
    const header = (req as { headers?: Record<string, unknown> } | undefined)
      ?.headers?.['x-request-id'];
    return typeof header === 'string' && REQUEST_ID.test(header)
      ? header
      : randomUUID();
  },
});

// Call after dotenv has loaded (instrument.ts is the first import in main.ts).
export function observeOptions() {
  const env = process.env;
  const sampleRate = Number(env.OBSERVE_SAMPLE_RATE);

  return {
    enabled:
      env.OBSERVE_ENABLED !== 'false' &&
      Boolean(env.OBSERVE_APP_KEY && env.OBSERVE_APP_SECRET),
    appKey: env.OBSERVE_APP_KEY,
    appSecret: env.OBSERVE_APP_SECRET,
    serviceId: env.OBSERVE_SERVICE_ID || 'talkingbirds-backend',
    forwardLogs: env.OBSERVE_FORWARD_LOGS !== 'false',
    tracesSampleRate: sampleRate > 0 && sampleRate <= 1 ? sampleRate : 1,
    // Expected client errors are still counted, without their span trees.
    skipSpans: [401, 403, 404],
    http: {
      ignore: (req: { url?: string; originalUrl?: string }) =>
        /^\/api\/v1\/(health|docs)/.test(req.originalUrl ?? req.url ?? ''),
      getUserId: (req: { user?: { id?: string } }) =>
        req.user?.id ?? 'anonymous',
      capture: { slowerThanMs: 2000 },
    },
  };
}
