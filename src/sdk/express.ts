import { Request, Response, NextFunction } from 'express';

export interface ApiGuardExpressOptions {
  apiUrl?: string;         // The URL of the API Guard instance (e.g., https://api.apiguard.com)
  requiredScopes?: string[]; // Scopes required to access this endpoint
}

export function apiGuard(options: ApiGuardExpressOptions = {}) {
  const apiUrl = options.apiUrl || 'https://api.apiguard.com';
  const requiredScopes = options.requiredScopes;

  return async (req: Request, res: Response, next: NextFunction) => {
    let apiKey = '';
    const authHeader = req.headers['authorization'];
    const customHeader = req.headers['x-api-key'];

    if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      apiKey = authHeader.substring(7).trim();
    } else if (customHeader && typeof customHeader === 'string') {
      apiKey = customHeader.trim();
    }

    if (!apiKey) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'API key is missing. Use Authorization header or x-api-key header.',
      });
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

      if (limit) res.setHeader('X-RateLimit-Limit', limit);
      if (remaining) res.setHeader('X-RateLimit-Remaining', remaining);
      if (reset) res.setHeader('X-RateLimit-Reset', reset);
      if (retryAfter) res.setHeader('Retry-After', retryAfter);

      const body = await response.json();

      if (!response.ok) {
        return res.status(response.status).json(body);
      }

      // Attach verification payload to request context for downstream route handler access
      (req as any).apiKeyInfo = body;
      next();
    } catch (err) {
      console.error('API Guard Express SDK: Verification request failed:', err);
      return res.status(500).json({
        error: 'Internal Server Error',
        message: 'Failed to contact API Guard validation server.',
      });
    }
  };
}
