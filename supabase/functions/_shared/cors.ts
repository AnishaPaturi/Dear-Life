// Shared CORS helper for Supabase Edge Functions.
// Authenticated endpoints never emit wildcard Access-Control-Allow-Origin.

export function getCorsHeaders(req: Request): Record<string, string> {
  const allowedRaw = Deno.env.get('INTEGRATION_ALLOWED_ORIGINS') ?? '';
  const allowed = allowedRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const origin = req.headers.get('Origin') ?? '';
  const isAllowed = origin && allowed.includes(origin);

  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-dearlife-provider, x-dearlife-timestamp, x-dearlife-nonce, x-dearlife-signature',
    'Vary': 'Origin',
  };

  if (isAllowed) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}

export function jsonResponse(
  body: unknown,
  status: number,
  req: Request,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...getCorsHeaders(req),
    },
  });
}
