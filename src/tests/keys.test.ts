import { describe, it } from 'node:test';
import assert from 'node:assert';
import { generateApiKey, verifyApiKey } from '../lib/keys';

describe('API Key Cryptographic Utilities', () => {
  it('should generate keys with correct prefix, secret, and hash format', () => {
    const { key, prefix, hashedKey } = generateApiKey();

    // Verify key structure
    assert.ok(key);
    assert.ok(key.startsWith('apig_live_'));

    // Verify prefix structure (apig_live_ + 8 characters)
    assert.ok(prefix);
    assert.ok(prefix.startsWith('apig_live_'));
    assert.strictEqual(prefix.length, 18); 

    // Verify SHA-256 hash length (64 hex characters)
    assert.ok(hashedKey);
    assert.strictEqual(hashedKey.length, 64);
  });

  it('should successfully validate an authentic API key against its SHA-256 hash', () => {
    const { key, hashedKey } = generateApiKey();
    const result = verifyApiKey(key, hashedKey);
    assert.strictEqual(result, true);
  });

  it('should reject verification when the key has been modified or is incorrect', () => {
    const { key, hashedKey } = generateApiKey();
    
    // Test modified secret
    const tamperedKey = key + 'a';
    assert.strictEqual(verifyApiKey(tamperedKey, hashedKey), false);

    // Test totally different key
    const anotherKey = generateApiKey().key;
    assert.strictEqual(verifyApiKey(anotherKey, hashedKey), false);
  });
});
