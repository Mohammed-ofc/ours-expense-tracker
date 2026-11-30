export interface SessionPayload {
  username: string;
  exp: number; // Unix timestamp in ms
}

const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const COOKIE_NAME = 'ours_session';

// Constant-time string comparison to prevent timing attacks
export function constantTimeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

// Convert ArrayBuffer to hex string
function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// Compute SHA-256 hash formatted as hex
export async function sha256Hex(data: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(data));
  return bufferToHex(digest);
}

// Sign session token using HMAC-SHA256
export async function createSessionToken(username: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const payload: SessionPayload = {
    username,
    exp: Date.now() + SESSION_DURATION_MS,
  };
  const payloadStr = btoa(JSON.stringify(payload));

  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(payloadStr));
  const sigHex = bufferToHex(signature);

  return `${payloadStr}.${sigHex}`;
}

// Verify session token
export async function verifySessionToken(token: string, secret: string): Promise<SessionPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [payloadStr, signatureHex] = parts;
    const enc = new TextEncoder();

    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    // Convert hex back to Uint8Array
    const match = signatureHex.match(/.{1,2}/g);
    if (!match) return null;
    const sigBytes = new Uint8Array(match.map(byte => parseInt(byte, 16)));

    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, enc.encode(payloadStr));
    if (!valid) return null;

    const payload: SessionPayload = JSON.parse(atob(payloadStr));
    if (Date.now() > payload.exp) {
      return null; // Expired
    }

    return payload;
  } catch (err) {
    return null;
  }
}

// Parse cookie header
export function getCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  const cookies = header.split(';');
  for (let cookie of cookies) {
    const [k, v] = cookie.trim().split('=');
    if (k === name) return decodeURIComponent(v || '');
  }
  return null;
}

// Format Set-Cookie header string
export function makeSessionCookie(token: string, isProduction: boolean = true): string {
  const maxAge = SESSION_DURATION_MS / 1000;
  // If running in cross-origin mode (frontend on Github Pages, worker on cloudflare.workers.dev),
  // SameSite=None; Secure is required so credentials: 'include' can send the cookie.
  // HttpOnly prevents XSS theft.
  const secureFlag = isProduction ? 'Secure; ' : '';
  const sameSite = isProduction ? 'None' : 'Lax';
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; HttpOnly; ${secureFlag}SameSite=${sameSite}`;
}

export function makeLogoutCookie(isProduction: boolean = true): string {
  const secureFlag = isProduction ? 'Secure; ' : '';
  const sameSite = isProduction ? 'None' : 'Lax';
  return `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; ${secureFlag}SameSite=${sameSite}`;
}

export { COOKIE_NAME };
