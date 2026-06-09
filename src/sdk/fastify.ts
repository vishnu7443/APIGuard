import { FastifyRequest, FastifyReply } from 'fastify';

export interface ApiGuardFastifyOptions {
  apiUrl?: string;         // The URL of the API Guard instance (e.g., https://api.apiguard.com)
  requiredScopes?: string[]; // Scopes required to access this endpoint
}

export function apiGuard(options: ApiGuardFastifyOptions = {}) {
  const apiUrl = options.apiUrl || 'https://api.apiguard.com';
  const requiredScopes = options.requiredScopes;

  return async (request: FastifyRequest, reply: FastifyReply) => {
    let apiKey = '';
    const authHeader = request.headers['authorization'];
    const customHeader = request.headers['x-api-key'];

    if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      apiKey = authHeader.substring(7).trim();
    } else if (customHeader && typeof customHeader === 'string') {
      apiKey = customHeader.trim();
    }

    if (!apiKey) {
      reply.code(401).send({
        error: 'Unauthorized',
        message: 'API key is missing. Use Authorization header or x-api-key header.',
      });
      return;
    }

    try {
      const response = await fetch(`${apiUrl.replace(/\/$/, '')}/api/v1/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ requiredScopes }),
      });

      // Extract and forward rate limiting headers
      const limit = response.headers.get('X-RateLimit-Limit');
      const remaining = response.headers.get('X-RateLimit-Remaining');
      const reset = response.headers.get('X-RateLimit-Reset');
      const retryAfter = response.headers.get('Retry-After');

      if (limit) reply.header('X-RateLimit-Limit', limit);
      if (remaining) reply.header('X-RateLimit-Remaining', remaining);
      if (reset) reply.header('X-RateLimit-Reset', reset);
      if (retryAfter) reply.header('Retry-After', retryAfter);

      const body = await response.json();

      if (!response.ok) {
        reply.code(response.status).send(body);
        return;
      }

      // Attach verification payload to request context
      (request as any).apiKeyInfo = body;
    } catch (err) {
      request.log.error(err, 'API Guard Fastify SDK: Verification request failed');
      reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Failed to contact API Guard validation server.',
      });
    }
  };
}
