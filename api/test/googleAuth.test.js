const test = require('node:test');
const assert = require('node:assert/strict');
const User = require('../models/UserMySQL');
const userController = require('../controllers/userController');
const googleTokenVerifier = require('../services/googleTokenVerifier');
const { GoogleTokenVerificationError } = googleTokenVerifier;

const makeResponse = () => ({
  statusCode: 200,
  body: undefined,
  cookieValue: undefined,
  cookieOptions: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  cookie(name, value, options) {
    assert.equal(name, 'token');
    this.cookieValue = value;
    this.cookieOptions = options;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

const makeUser = (overrides = {}) => ({
  id: 51,
  name: 'Test Person',
  email: 'person@example.com',
  password: 'hashed-password',
  googleSubject: null,
  getJwtToken: () => 'application-jwt',
  toJSON() {
    return { ...this };
  },
  save: async () => {},
  ...overrides,
});

const setUpMocks = (t, {
  identity,
  verifyError,
  verifyImplementation,
  findOne,
  create,
} = {}) => {
  const previousClientId = process.env.GOOGLE_CLIENT_ID;
  const previousJwtSecret = process.env.JWT_SECRET;
  const previousNodeEnv = process.env.NODE_ENV;
  const originalVerify = googleTokenVerifier.verifyGoogleIdToken;
  const originalFindOne = User.findOne;
  const originalCreate = User.create;

  process.env.GOOGLE_CLIENT_ID = 'offbeat-test-client.apps.googleusercontent.com';
  process.env.JWT_SECRET = 'google-auth-test-secret';
  process.env.NODE_ENV = 'development';
  googleTokenVerifier.verifyGoogleIdToken = async () => {
    if (verifyImplementation) return verifyImplementation();
    if (verifyError) throw verifyError;
    return identity || {
      subject: 'google-subject-123',
      email: 'person@example.com',
      name: 'Test Person',
      picture: 'https://example.com/avatar.jpg',
    };
  };
  User.findOne = findOne || (async () => null);
  User.create = create || (async () => makeUser());

  t.after(() => {
    googleTokenVerifier.verifyGoogleIdToken = originalVerify;
    User.findOne = originalFindOne;
    User.create = originalCreate;
    if (previousClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = previousClientId;
    if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwtSecret;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  });
};

test('valid Google identity creates a subject-linked user and issues only an HttpOnly cookie', async (t) => {
  let created;
  let queryCount = 0;
  setUpMocks(t, {
    findOne: async () => {
      queryCount += 1;
      return null;
    },
    create: async (values) => {
      created = values;
      return makeUser(values);
    },
  });
  const res = makeResponse();

  await userController.googleLogin({ body: { idToken: 'original-google-id-token' } }, res);

  assert.equal(queryCount, 2);
  assert.equal(created.googleSubject, 'google-subject-123');
  assert.equal(created.email, 'person@example.com');
  assert.equal(typeof created.password, 'string');
  assert.notEqual(created.password, 'original-google-id-token');
  assert.equal(res.statusCode, 200);
  assert.equal(res.cookieValue, 'application-jwt');
  assert.equal(res.cookieOptions.httpOnly, true);
  assert.equal(res.cookieOptions.secure, false);
  assert.equal(res.cookieOptions.sameSite, 'lax');
  assert.equal('token' in res.body, false);
  assert.equal('password' in res.body.user, false);
  assert.equal('googleSubject' in res.body.user, false);
});

test('a previously linked Google subject authenticates the existing account without email-based lookup', async (t) => {
  const linkedUser = makeUser({ googleSubject: 'google-subject-123' });
  const queries = [];
  let createCalls = 0;
  setUpMocks(t, {
    findOne: async (query) => {
      queries.push(query.where);
      return linkedUser;
    },
    create: async () => {
      createCalls += 1;
      return makeUser();
    },
  });
  const res = makeResponse();

  await userController.googleLogin({
    body: { idToken: 'valid-google-id-token', email: 'attacker@example.com' },
  }, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(queries, [{ googleSubject: 'google-subject-123' }]);
  assert.equal(res.body.user.email, 'person@example.com');
  assert.equal(createCalls, 0);
});

test('invalid and expired Google tokens never query users or issue an application session', async (t) => {
  let databaseCalls = 0;
  setUpMocks(t, {
    verifyError: new Error('invalid or expired token'),
    findOne: async () => {
      databaseCalls += 1;
      return null;
    },
    create: async () => {
      databaseCalls += 1;
      return makeUser();
    },
  });
  const res = makeResponse();

  await userController.googleLogin({
    body: { idToken: 'expired-or-invalid-token', email: 'victim@example.com' },
  }, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.code, 'GOOGLE_ID_TOKEN_INVALID');
  assert.equal(databaseCalls, 0);
  assert.equal(res.cookieValue, undefined);
  assert.equal(JSON.stringify(res.body).includes('victim@example.com'), false);
});

test('missing and empty ID tokens reject a victim email without consulting the database', async (t) => {
  let verifierCalls = 0;
  let databaseCalls = 0;
  setUpMocks(t, {
    verifyImplementation: async () => {
      verifierCalls += 1;
    },
    findOne: async () => {
      databaseCalls += 1;
      return null;
    },
  });

  for (const body of [
    { email: 'victim@example.com' },
    { idToken: '', email: 'victim@example.com' },
  ]) {
    const res = makeResponse();
    await userController.googleLogin({ body }, res);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.code, 'GOOGLE_ID_TOKEN_REQUIRED');
    assert.equal(res.cookieValue, undefined);
  }
  assert.equal(verifierCalls, 0);
  assert.equal(databaseCalls, 0);
});

test('unverified Google email is rejected before user lookup', async (t) => {
  let databaseCalls = 0;
  setUpMocks(t, {
    verifyError: new GoogleTokenVerificationError('GOOGLE_EMAIL_UNVERIFIED'),
    findOne: async () => {
      databaseCalls += 1;
      return null;
    },
  });
  const res = makeResponse();

  await userController.googleLogin({ body: { idToken: 'valid-signature-unverified-email' } }, res);

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.code, 'GOOGLE_EMAIL_UNVERIFIED');
  assert.equal(databaseCalls, 0);
});

test('Google verification service outages return 503 without disclosing internals', async (t) => {
  setUpMocks(t, {
    verifyError: Object.assign(new Error('private upstream details'), {
      code: 'ECONNRESET',
    }),
  });
  const res = makeResponse();

  await userController.googleLogin({ body: { idToken: 'valid-format-token' } }, res);

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, 'GOOGLE_AUTH_UNAVAILABLE');
  assert.equal(JSON.stringify(res.body).includes('private upstream details'), false);
});

test('a password account with a matching email requires explicit authenticated linking', async (t) => {
  const passwordUser = makeUser();
  const queries = [];
  let createCalls = 0;
  setUpMocks(t, {
    findOne: async (query) => {
      queries.push(query.where);
      return query.where.googleSubject ? null : passwordUser;
    },
    create: async () => {
      createCalls += 1;
      return makeUser();
    },
  });
  const res = makeResponse();

  await userController.googleLogin({ body: { idToken: 'valid-google-id-token' } }, res);

  assert.deepEqual(queries, [
    { googleSubject: 'google-subject-123' },
    { email: 'person@example.com' },
  ]);
  assert.equal(res.statusCode, 409);
  assert.equal(res.body.code, 'GOOGLE_ACCOUNT_LINK_REQUIRED');
  assert.equal(res.cookieValue, undefined);
  assert.equal(createCalls, 0);
});

test('Google linking requires a verified matching email and rejects a different linked subject', async (t) => {
  const passwordUser = makeUser({ googleSubject: 'previous-google-subject' });
  setUpMocks(t, {
    findOne: async () => null,
  });

  const subjectMismatch = makeResponse();
  await userController.linkGoogleAccount({
    user: passwordUser,
    body: { idToken: 'valid-google-id-token' },
  }, subjectMismatch);
  assert.equal(subjectMismatch.statusCode, 409);
  assert.equal(subjectMismatch.body.code, 'GOOGLE_ACCOUNT_ALREADY_LINKED');
  assert.equal(passwordUser.googleSubject, 'previous-google-subject');

  const emailMismatch = makeResponse();
  await userController.linkGoogleAccount({
    user: makeUser({ email: 'different@example.com' }),
    body: { idToken: 'valid-google-id-token' },
  }, emailMismatch);
  assert.equal(emailMismatch.statusCode, 403);
  assert.equal(emailMismatch.body.code, 'GOOGLE_ACCOUNT_EMAIL_MISMATCH');
});

test('Google linking stores the verified subject only for the authenticated matching user', async (t) => {
  const passwordUser = makeUser();
  let saved = false;
  passwordUser.save = async () => {
    saved = true;
  };
  setUpMocks(t, {
    findOne: async () => null,
  });
  const res = makeResponse();

  await userController.linkGoogleAccount({
    user: passwordUser,
    body: { idToken: 'valid-google-id-token' },
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(saved, true);
  assert.equal(passwordUser.googleSubject, 'google-subject-123');
  assert.equal('token' in res.body, false);
});

test('missing Google OAuth configuration fails closed', async (t) => {
  const previousClientId = process.env.GOOGLE_CLIENT_ID;
  const previousJwtSecret = process.env.JWT_SECRET;
  delete process.env.GOOGLE_CLIENT_ID;
  process.env.JWT_SECRET = 'google-auth-test-secret';
  t.after(() => {
    if (previousClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = previousClientId;
    if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwtSecret;
  });
  const res = makeResponse();

  await userController.googleLogin({ body: { idToken: 'any-token' } }, res);

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, 'GOOGLE_AUTH_UNAVAILABLE');
  assert.equal(res.cookieValue, undefined);
});

test('normal email/password login still uses the application session cookie', async (t) => {
  const user = makeUser({
    isValidatedPassword: async (password) => password === 'correct-password',
  });
  setUpMocks(t, {
    findOne: async () => user,
  });
  const res = makeResponse();

  await userController.login({
    body: { email: 'person@example.com', password: 'correct-password' },
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.cookieValue, 'application-jwt');
  assert.equal(res.cookieOptions.httpOnly, true);
  assert.equal('token' in res.body, false);
  assert.equal('password' in res.body.user, false);
});

test('normal registration still creates an account and establishes the cookie session', async (t) => {
  let created;
  setUpMocks(t, {
    findOne: async () => null,
    create: async (values) => {
      created = values;
      return makeUser(values);
    },
  });
  const res = makeResponse();

  await userController.register({
    body: {
      name: 'New Person',
      email: 'new-person@example.com',
      password: 'valid-password',
    },
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(created.email, 'new-person@example.com');
  assert.equal(res.cookieOptions.httpOnly, true);
  assert.equal('token' in res.body, false);
});

test('logout clears the application session cookie', async () => {
  const res = makeResponse();
  res.clearCookie = (name) => {
    res.clearedCookie = name;
    return res;
  };

  await userController.logout({}, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.clearedCookie, 'token');
  assert.equal(res.body.success, true);
});

test('production auth cookies remain Secure, HttpOnly, and SameSite=None', async (t) => {
  setUpMocks(t, {});
  process.env.NODE_ENV = 'production';
  const res = makeResponse();

  await userController.googleLogin({ body: { idToken: 'valid-google-id-token' } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.cookieOptions.httpOnly, true);
  assert.equal(res.cookieOptions.secure, true);
  assert.equal(res.cookieOptions.sameSite, 'none');
});
