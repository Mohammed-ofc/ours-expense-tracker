import {
  constantTimeCompare,
  sha256Hex,
  createSessionToken,
  verifySessionToken,
  getCookie,
  makeSessionCookie,
  makeLogoutCookie,
  COOKIE_NAME,
} from './auth';
import { GistClient } from './gist';
import { validateHouseholdData } from './validation';

export interface Env {
  LOGIN_USERNAME: string;
  LOGIN_PASSWORD_HASH: string; // SHA-256 hex string of password
  GITHUB_TOKEN: string;
  GIST_ID: string;
  SESSION_SECRET: string;
  ALLOWED_ORIGIN?: string; // Optional custom origin or defaults to '*' or GitHub Pages origin
  ENVIRONMENT?: string;
}

// In-memory IP rate limiting for login attempts
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record || now > record.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 60 * 1000 }); // 1 min window
    return true;
  }
  if (record.count >= 5) {
    return false; // Max 5 login attempts per minute
  }
  record.count += 1;
  return true;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const isProduction = env.ENVIRONMENT !== 'development';

    // CORS configuration:
    // Support matching the allowed origin or localhost in dev.
    // If ALLOWED_ORIGIN is specified (e.g. https://<username>.github.io), check against it.
    let allowedOrigin = origin;
    if (env.ALLOWED_ORIGIN && env.ALLOWED_ORIGIN !== '*') {
      if (origin === env.ALLOWED_ORIGIN || origin.startsWith('http://localhost:')) {
        allowedOrigin = origin;
      } else {
        allowedOrigin = env.ALLOWED_ORIGIN;
      }
    } else if (!allowedOrigin) {
      allowedOrigin = '*';
    }

    const corsHeaders: Record<string, string> = {
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Revision, X-Requested-With',
      'Access-Control-Allow-Credentials': 'true',
    };

    // Preflight OPTIONS handling
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    // Health endpoint (public)
    if (url.pathname === '/api/health' && request.method === 'GET') {
      return new Response(
        JSON.stringify({
          status: 'ok',
          app: 'OURS Expense Tracker API',
          timestamp: new Date().toISOString(),
          gistConfigured: Boolean(env.GIST_ID && env.GITHUB_TOKEN),
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';

    // POST /api/login
    if (url.pathname === '/api/login' && request.method === 'POST') {
      if (!checkRateLimit(clientIp)) {
        return new Response(
          JSON.stringify({ error: 'Too many login attempts. Please wait 1 minute.' }),
          {
            status: 429,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      try {
        const body = (await request.json()) as { username?: string; password?: string };
        const { username, password } = body;

        if (!username || !password) {
          return new Response(
            JSON.stringify({ error: 'Username and password are required.' }),
            {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        const expectedUser = env.LOGIN_USERNAME || 'Salludharsha';
        const expectedHash = env.LOGIN_PASSWORD_HASH;

        const inputHash = await sha256Hex(password);

        const userMatch = constantTimeCompare(username, expectedUser);
        const passMatch = expectedHash ? constantTimeCompare(inputHash, expectedHash) : false;

        if (!userMatch || !passMatch) {
          return new Response(
            JSON.stringify({ error: 'Invalid username or password.' }),
            {
              status: 401,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        // Generate session token
        const secret = env.SESSION_SECRET || 'ours-fallback-secret-key-32-chars-long';
        const sessionToken = await createSessionToken(username, secret);
        const cookie = makeSessionCookie(sessionToken, isProduction);

        return new Response(
          JSON.stringify({
            success: true,
            user: { username },
          }),
          {
            status: 200,
            headers: {
              ...corsHeaders,
              'Content-Type': 'application/json',
              'Set-Cookie': cookie,
            },
          }
        );
      } catch (err: any) {
        return new Response(
          JSON.stringify({ error: err.message || 'Login failed.' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    // POST /api/logout
    if (url.pathname === '/api/logout' && request.method === 'POST') {
      const cookie = makeLogoutCookie(isProduction);
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Set-Cookie': cookie,
        },
      });
    }

    // Authenticate session for protected endpoints
    const cookieHeader = request.headers.get('Cookie');
    const token = getCookie(cookieHeader, COOKIE_NAME);
    const secret = env.SESSION_SECRET || 'ours-fallback-secret-key-32-chars-long';

    if (!token) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Session missing' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const session = await verifySessionToken(token, secret);
    if (!session) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Session invalid or expired' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Initialize Gist Client
    if (!env.GITHUB_TOKEN || !env.GIST_ID) {
      return new Response(
        JSON.stringify({
          error: 'Server configuration error: GITHUB_TOKEN or GIST_ID missing.',
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const gistClient = new GistClient(env.GITHUB_TOKEN, env.GIST_ID);

    // GET /api/data
    if (url.pathname === '/api/data' && request.method === 'GET') {
      try {
        const gistResult = await gistClient.getData();
        return new Response(
          JSON.stringify({
            data: gistResult.data,
            revision: gistResult.revision,
          }),
          {
            status: 200,
            headers: {
              ...corsHeaders,
              'Content-Type': 'application/json',
              'ETag': gistResult.revision,
            },
          }
        );
      } catch (err: any) {
        return new Response(
          JSON.stringify({ error: err.message || 'Failed to read data from storage.' }),
          {
            status: 502,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    // PUT /api/data (Save full dataset with optimistic concurrency check)
    if (url.pathname === '/api/data' && request.method === 'PUT') {
      try {
        const body = (await request.json()) as { data?: unknown; revision?: string };
        const validation = validateHouseholdData(body.data);

        if (!validation.valid || !validation.sanitized) {
          return new Response(
            JSON.stringify({ error: `Validation error: ${validation.error}` }),
            {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }

        const expectedRevision = body.revision || request.headers.get('X-Revision') || undefined;

        try {
          const saveRes = await gistClient.saveData(validation.sanitized, expectedRevision);
          return new Response(
            JSON.stringify({
              success: true,
              revision: saveRes.revision,
              updatedAt: validation.sanitized.updatedAt,
            }),
            {
              status: 200,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        } catch (saveErr: any) {
          if (saveErr.isConflict) {
            return new Response(
              JSON.stringify({
                error: 'Conflict: Data was modified on another device or session.',
                isConflict: true,
                latestData: saveErr.latestData,
                latestRevision: saveErr.latestRevision,
              }),
              {
                status: 409,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
              }
            );
          }
          throw saveErr;
        }
      } catch (err: any) {
        return new Response(
          JSON.stringify({ error: err.message || 'Failed to save data.' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    return new Response(JSON.stringify({ error: 'Endpoint not found' }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  },
};
