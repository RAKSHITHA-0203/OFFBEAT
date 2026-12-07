const test = require('node:test');
const assert = require('node:assert/strict');
const { OAuth2Client } = require('google-auth-library');
const {
  GoogleTokenVerificationError,
  verifyGoogleIdToken,
} = require('../services/googleTokenVerifier');

const clientId = 'offbeat-test-client.apps.googleusercontent.com';
const validPayload = () => ({
  aud: clientId,
  iss: 'https://accounts.google.com',
  exp: Math.floor(Date.now() / 1000) + 60,
  sub: 'google-subject-123',
  email: 'person@example.com',
  email_verified: true,
  name: 'Test Person',
  picture: 'https://example.com/avatar.jpg',
});

test('Google ID token verification sends the original token and configured audience to Google', async (t) => {
  const originalVerify = OAuth2Client.prototype.verifyIdToken;
  const payload = validPayload();
  let observed;
  OAuth2Client.prototype.verifyIdToken = async (options) => {
    observed = options;
    return { getPayload: () => payload };
  };
  t.after(() => {
    OAuth2Client.prototype.verifyIdToken = originalVerify;
  });

  const identity = await verifyGoogleIdToken('original.google.id.token', clientId);
  assert.deepEqual(observed, {
    idToken: 'original.google.id.token',
    audience: clientId,
  });
  assert.deepEqual(identity, {
    subject: 'google-subject-123',
    email: 'person@example.com',
    name: 'Test Person',
    picture: 'https://example.com/avatar.jpg',
  });
});

test('Google ID token claims reject an incorrect audience, issuer, expiry, subject, or email', async (t) => {
  const originalVerify = OAuth2Client.prototype.verifyIdToken;
  let payload = validPayload();
  OAuth2Client.prototype.verifyIdToken = async () => ({ getPayload: () => payload });
  t.after(() => {
    OAuth2Client.prototype.verifyIdToken = originalVerify;
  });

  const invalidCases = [
    ['incorrect audience', { aud: 'other-client-id' }, 'GOOGLE_TOKEN_INVALID'],
    ['untrusted issuer', { iss: 'https://attacker.example' }, 'GOOGLE_TOKEN_INVALID'],
    ['expired token', { exp: Math.floor(Date.now() / 1000) - 1 }, 'GOOGLE_TOKEN_INVALID'],
    ['missing subject', { sub: ' ' }, 'GOOGLE_TOKEN_INVALID'],
    ['invalid email', { email: 'not-an-email' }, 'GOOGLE_TOKEN_INVALID'],
    ['unverified email', { email_verified: false }, 'GOOGLE_EMAIL_UNVERIFIED'],
  ];

  for (const [description, overrides, code] of invalidCases) {
    payload = { ...validPayload(), ...overrides };
    await assert.rejects(
      verifyGoogleIdToken('mocked.google.id.token', clientId),
      (error) => error instanceof GoogleTokenVerificationError && error.code === code,
      description,
    );
  }
});

test('Google library verification failures reject malformed or cryptographically invalid tokens', async (t) => {
  const originalVerify = OAuth2Client.prototype.verifyIdToken;
  OAuth2Client.prototype.verifyIdToken = async () => {
    throw new Error('mock token signature failure');
  };
  t.after(() => {
    OAuth2Client.prototype.verifyIdToken = originalVerify;
  });

  await assert.rejects(
    verifyGoogleIdToken('malformed-token', clientId),
    /mock token signature failure/,
  );
});
