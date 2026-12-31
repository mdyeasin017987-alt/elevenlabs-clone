import { createHmac, timingSafeEqual } from 'node:crypto';

export function isValidXelPaySignature(
  rawBody: Buffer,
  signature: string,
  secret: string,
): boolean {
  if (!/^[\da-f]{64}$/i.test(signature)) return false;

  const expected = createHmac('sha256', secret).update(rawBody).digest();
  const received = Buffer.from(signature, 'hex');

  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}
