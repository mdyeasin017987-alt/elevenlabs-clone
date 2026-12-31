import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { isValidXelPaySignature } from './xelpay-signature.js';

describe('isValidXelPaySignature', () => {
  const rawBody = Buffer.from('{"event":"payment.success"}');
  const secret = 'test-webhook-secret';
  const signature = createHmac('sha256', secret).update(rawBody).digest('hex');

  it('accepts a matching HMAC of the exact raw bytes', () => {
    expect(isValidXelPaySignature(rawBody, signature, secret)).toBe(true);
  });

  it('rejects altered bodies and malformed signatures', () => {
    expect(
      isValidXelPaySignature(
        Buffer.from(`${rawBody.toString()} `),
        signature,
        secret,
      ),
    ).toBe(false);
    expect(isValidXelPaySignature(rawBody, 'not-a-hex-signature', secret)).toBe(
      false,
    );
  });
});
