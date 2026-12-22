// Shared cryptographic helpers for Dear, Life integration Edge Functions.
// Uses Web Crypto API available natively in Deno / Supabase Edge Runtime.

const encoder = new TextEncoder();

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return toHex(new Uint8Array(digest));
}

export function generateSecureToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Computes HMAC-SHA256 signature over canonical string:
 * `${timestamp}.${nonce}.${rawBody}`
 */
export async function computeWebhookSignature(
  secret: string,
  timestamp: string,
  nonce: string,
  rawBody: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(`${timestamp}.${nonce}.${rawBody}`),
  );
  return `v1=${toHex(new Uint8Array(sig))}`;
}

export function getProviderSecret(providerId: string): string | null {
  if (providerId === 'booklynn') {
    return Deno.env.get('BOOKLYNN_WEBHOOK_SECRET') ?? null;
  }
  const envKey = `${providerId.toUpperCase().replace(/[^A-Z0-9]/g, '_')}_WEBHOOK_SECRET`;
  return Deno.env.get(envKey) ?? null;
}

export interface SignedRequestVerification {
  ok: boolean;
  providerId?: string;
  nonce?: string;
  timestampMs?: number;
  errorCode?: string;
  errorMessage?: string;
}

export async function verifySignedServerRequest(
  req: Request,
  rawBody: string,
): Promise<SignedRequestVerification> {
  const providerId = req.headers.get('X-DearLife-Provider')?.trim().toLowerCase() ?? '';
  const timestampStr = req.headers.get('X-DearLife-Timestamp')?.trim() ?? '';
  const nonce = req.headers.get('X-DearLife-Nonce')?.trim() ?? '';
  const signature = req.headers.get('X-DearLife-Signature')?.trim() ?? '';

  if (!providerId || !timestampStr || !nonce || !signature) {
    return {
      ok: false,
      errorCode: 'MISSING_SIGNATURE_HEADERS',
      errorMessage: 'Required signed request headers are missing.',
    };
  }

  if (nonce.length < 16 || nonce.length > 128) {
    return {
      ok: false,
      errorCode: 'INVALID_NONCE',
      errorMessage: 'Nonce must be between 16 and 128 characters.',
    };
  }

  const timestampSec = Number(timestampStr);
  if (!Number.isFinite(timestampSec)) {
    return {
      ok: false,
      errorCode: 'INVALID_TIMESTAMP',
      errorMessage: 'Timestamp must be Unix epoch seconds.',
    };
  }

  const maxSkewSec = Number(Deno.env.get('INTEGRATION_MAX_SKEW_SECONDS') ?? '300');
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - timestampSec) > maxSkewSec) {
    return {
      ok: false,
      errorCode: 'TIMESTAMP_OUT_OF_RANGE',
      errorMessage: 'Request timestamp is outside the allowed replay window.',
    };
  }

  const secret = getProviderSecret(providerId);
  if (!secret) {
    return {
      ok: false,
      errorCode: 'PROVIDER_SECRET_NOT_CONFIGURED',
      errorMessage: `Webhook secret is not configured for provider "${providerId}".`,
    };
  }

  const expected = await computeWebhookSignature(secret, timestampStr, nonce, rawBody);
  if (!timingSafeEqual(expected, signature)) {
    return {
      ok: false,
      errorCode: 'INVALID_SIGNATURE',
      errorMessage: 'HMAC request signature verification failed.',
    };
  }

  return {
    ok: true,
    providerId,
    nonce,
    timestampMs: timestampSec * 1000,
  };
}
