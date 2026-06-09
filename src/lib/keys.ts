import crypto from 'crypto';

export interface GeneratedKey {
  key: string;      // The full key, only shown ONCE at creation
  prefix: string;   // Public prefix, stored for quick lookup (e.g., apig_live_1a2b3c4d)
  hashedKey: string; // SHA-256 hash of the full key, stored in the DB
}

/**
 * Generates a high-entropy 32-byte API key.
 * Formatted as: apig_live_[8_char_prefix][56_char_secret]
 */
export function generateApiKey(): GeneratedKey {
  // 32 secure random bytes = 256 bits of entropy
  const randomBytes = crypto.randomBytes(32);
  const secretHex = randomBytes.toString('hex'); // 64 hex characters
  
  const prefix = `apig_live_${secretHex.substring(0, 8)}`;
  const key = `apig_live_${secretHex}`;
  
  // Hash the full key using SHA-256
  const hashedKey = crypto.createHash('sha256').update(key).digest('hex');
  
  return {
    key,
    prefix,
    hashedKey,
  };
}

/**
 * Validates an incoming API key against a stored hashed key in constant-time.
 * Uses crypto.timingSafeEqual to prevent side-channel timing attacks.
 */
export function verifyApiKey(incomingKey: string, storedHashedKey: string): boolean {
  // Compute SHA-256 of the incoming key
  const computedHash = crypto.createHash('sha256').update(incomingKey).digest('hex');
  
  const computedBuffer = Buffer.from(computedHash, 'hex');
  const storedBuffer = Buffer.from(storedHashedKey, 'hex');
  
  // Both are output of SHA-256 hex digest, so they must be exactly 32 bytes (64 hex characters).
  // Under normal circumstances, lengths are always equal. We check here defensively.
  if (computedBuffer.length !== storedBuffer.length) {
    return false;
  }
  
  return crypto.timingSafeEqual(computedBuffer, storedBuffer);
}
