import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getKeyMetadata, checkRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs'; // Use Node.js runtime for cryptography and Redis compatibility

export async function POST(req: NextRequest) {
  try {
    // 1. Extract API Key from headers
    let apiKey = '';
    const authHeader = req.headers.get('authorization');
    const customHeader = req.headers.get('x-api-key');

    if (authHeader && authHeader.startsWith('Bearer ')) {
      apiKey = authHeader.substring(7).trim();
    } else if (customHeader) {
      apiKey = customHeader.trim();
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'API key is missing. Use Authorization header or x-api-key header.' },
        { status: 401 }
      );
    }

    // 2. Hash the incoming API Key
    const hashedKey = crypto.createHash('sha256').update(apiKey).digest('hex');

    // 3. Retrieve Key Metadata (caches automatically)
    const keyInfo = await getKeyMetadata(hashedKey);

    if (!keyInfo) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Invalid API key.' },
        { status: 401 }
      );
    }

    // 4. Validate Scope Permissions (if client requests verification for specific scopes)
    let body: { requiredScopes?: string[] } = {};
    try {
      body = await req.json();
    } catch (e) {
      // Body is optional, ignore parse errors if empty
    }

    const { requiredScopes } = body;
    if (requiredScopes && Array.isArray(requiredScopes)) {
      const hasAllScopes = requiredScopes.every((scope) => keyInfo.scopes.includes(scope));
      if (!hasAllScopes) {
        return NextResponse.json(
          { error: 'Forbidden', message: 'Insufficient scopes for this request.' },
          { status: 403 }
        );
      }
    }

    // 5. Enforce Rate Limiting & Quota Checks
    const rateLimit = await checkRateLimit(keyInfo);

    // Build standard headers
    const headers = new Headers();
    headers.set('X-RateLimit-Limit', rateLimit.limit.toString());
    headers.set('X-RateLimit-Remaining', rateLimit.remaining.toString());
    headers.set('X-RateLimit-Reset', rateLimit.reset.toString());

    if (!rateLimit.allowed) {
      headers.set('Retry-After', rateLimit.reset.toString());
      return NextResponse.json(
        {
          error: 'Rate Limit Exceeded',
          message: rateLimit.message,
          reset: rateLimit.reset,
        },
        {
          status: rateLimit.statusCode,
          headers,
        }
      );
    }

    // 6. Return response
    return NextResponse.json(
      {
        valid: true,
        keyId: keyInfo.id,
        projectId: keyInfo.projectId,
        name: keyInfo.name,
        scopes: keyInfo.scopes,
        isReadOnly: rateLimit.isReadOnly,
        plan: keyInfo.orgPlan,
      },
      {
        status: 200,
        headers,
      }
    );
  } catch (error) {
    console.error('API Key validation error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', message: 'An unexpected error occurred during validation.' },
      { status: 500 }
    );
  }
}
