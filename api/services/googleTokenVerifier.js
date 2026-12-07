const { OAuth2Client } = require('google-auth-library');
const { parseEmail } = require('../utils/requestValidation');

class GoogleTokenVerificationError extends Error {
  constructor(code) {
    super(code);
    this.name = 'GoogleTokenVerificationError';
    this.code = code;
  }
}

const verifyGoogleIdToken = async (idToken, clientId) => {
  const client = new OAuth2Client(clientId);
  const ticket = await client.verifyIdToken({
    idToken,
    audience: clientId,
  });
  const payload = ticket.getPayload();
  const isAudienceValid = payload?.aud === clientId ||
    (Array.isArray(payload?.aud) && payload.aud.includes(clientId));

  if (!isAudienceValid ||
      !['accounts.google.com', 'https://accounts.google.com'].includes(payload?.iss) ||
      !Number.isFinite(payload?.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000) ||
      typeof payload.sub !== 'string' ||
      !payload.sub.trim()) {
    throw new GoogleTokenVerificationError('GOOGLE_TOKEN_INVALID');
  }

  if (payload.email_verified !== true) {
    throw new GoogleTokenVerificationError('GOOGLE_EMAIL_UNVERIFIED');
  }

  const parsedEmail = parseEmail(payload.email);
  if (!parsedEmail.valid) {
    throw new GoogleTokenVerificationError('GOOGLE_TOKEN_INVALID');
  }

  const parsedPicture = typeof payload.picture === 'string'
    ? (() => {
      try {
        const picture = new URL(payload.picture);
        return ['http:', 'https:'].includes(picture.protocol) ? picture.toString() : undefined;
      } catch (error) {
        return undefined;
      }
    })()
    : undefined;

  return {
    subject: payload.sub.trim(),
    email: parsedEmail.value,
    name: typeof payload.name === 'string' && payload.name.trim()
      ? payload.name.trim().slice(0, 100)
      : 'Google User',
    picture: parsedPicture,
  };
};

module.exports = {
  GoogleTokenVerificationError,
  verifyGoogleIdToken,
};
