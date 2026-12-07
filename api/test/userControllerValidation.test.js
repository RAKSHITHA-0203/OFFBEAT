const test = require('node:test');
const assert = require('node:assert/strict');
const User = require('../models/UserMySQL');
const userController = require('../controllers/userController');

const makeResponse = () => ({
  statusCode: 200,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  cookie() {
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('registration rejects invalid user input before database access', async () => {
  const originalFindOne = User.findOne;
  let queries = 0;
  User.findOne = async () => {
    queries += 1;
    return null;
  };

  try {
    const invalidRequests = [
      { name: 'Name', email: 'not-an-email', password: 'pass' },
      { name: ' ', email: 'person@example.com', password: 'pass' },
      { name: 'Name', email: 'person@example.com', password: '' },
      { name: 'Name', email: 'person@example.com', password: 'x'.repeat(129) },
      null,
    ];
    for (const body of invalidRequests) {
      const res = makeResponse();
      await userController.register({ body }, res);
      assert.equal(res.statusCode, 400);
      assert.ok(Array.isArray(res.body.errors));
    }
    assert.equal(queries, 0);
  } finally {
    User.findOne = originalFindOne;
  }
});

test('login rejects invalid credentials before database access', async () => {
  const originalFindOne = User.findOne;
  let queries = 0;
  User.findOne = async () => {
    queries += 1;
    return null;
  };
  try {
    for (const body of [
      { email: 'bad-email', password: 'pass' },
      { email: 'person@example.com', password: '' },
    ]) {
      const res = makeResponse();
      await userController.login({ body }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(queries, 0);
  } finally {
    User.findOne = originalFindOne;
  }
});

test('Google login requires an ID token instead of trusting profile fields', async () => {
  const originalFindOne = User.findOne;
  let queries = 0;
  User.findOne = async () => {
    queries += 1;
    return null;
  };
  try {
    const invalidEmail = makeResponse();
    await userController.googleLogin({ body: { email: 'invalid' } }, invalidEmail);
    assert.equal(invalidEmail.statusCode, 400);
    assert.equal(invalidEmail.body.code, 'GOOGLE_ID_TOKEN_REQUIRED');

    const invalidPicture = makeResponse();
    await userController.googleLogin({
      body: { email: 'person@example.com', picture: 'javascript:alert(1)' },
    }, invalidPicture);
    assert.equal(invalidPicture.statusCode, 400);
    assert.equal(queries, 0);
  } finally {
    User.findOne = originalFindOne;
  }
});

test('profile endpoints validate names and image URLs', async () => {
  const invalidUpload = makeResponse();
  await userController.uploadPicture({ body: { url: 'file:///secret' } }, invalidUpload);
  assert.equal(invalidUpload.statusCode, 400);

  const validUpload = makeResponse();
  await userController.uploadPicture({
    body: { url: 'https://images.example.com/avatar.jpg' },
  }, validUpload);
  assert.equal(validUpload.statusCode, 200);
  assert.equal(validUpload.body.url, 'https://images.example.com/avatar.jpg');

  const invalidProfile = makeResponse();
  await userController.updateUserDetails({
    user: { id: 1 },
    body: { name: '  ' },
  }, invalidProfile);
  assert.equal(invalidProfile.statusCode, 400);
});

test('login reports database outages separately from unknown users', async () => {
  const previousSecret = process.env.JWT_SECRET;
  const originalFindOne = User.findOne;
  const previousConsoleError = console.error;
  process.env.JWT_SECRET = 'user-controller-test-secret';
  User.findOne = async () => {
    throw new Error('database connection string');
  };
  console.error = () => {};
  try {
    const res = makeResponse();
    await userController.login({
      body: {
        email: `outage-${Date.now()}@example.com`,
        password: 'valid-password',
      },
    }, res);
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.code, 'AUTH_SERVICE_UNAVAILABLE');
  } finally {
    User.findOne = originalFindOne;
    console.error = previousConsoleError;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

test('profile failures use stable public error codes rather than exception details', async () => {
  const previousConsoleError = console.error;
  console.error = () => {};
  try {
    const profileResponse = makeResponse();
    await userController.getCurrentUser({
      user: {
        toJSON() {
          throw new Error('private database detail');
        },
      },
    }, profileResponse);
    assert.equal(profileResponse.statusCode, 500);
    assert.equal(profileResponse.body.error, 'internal_error');
    assert.equal(JSON.stringify(profileResponse.body).includes('private database detail'), false);
  } finally {
    console.error = previousConsoleError;
  }
});

test('authentication endpoints refuse to create tokens without JWT configuration', async () => {
  const previousSecret = process.env.JWT_SECRET;
  const previousGoogleClientId = process.env.GOOGLE_CLIENT_ID;
  const originalFindOne = User.findOne;
  const originalCreate = User.create;
  let databaseCalls = 0;
  delete process.env.JWT_SECRET;
  process.env.GOOGLE_CLIENT_ID = 'google-client-id';
  User.findOne = async () => {
    databaseCalls += 1;
    return null;
  };
  User.create = async () => {
    databaseCalls += 1;
    return null;
  };
  try {
    const requests = [
      [userController.register, { name: 'Person', email: 'person@example.com', password: 'pass' }],
      [userController.login, { email: 'person@example.com', password: 'pass' }],
      [userController.googleLogin, { idToken: 'valid-token' }],
    ];
    for (const [handler, body] of requests) {
      const res = makeResponse();
      await handler({ body }, res);
      assert.equal(res.statusCode, 503);
      assert.equal(res.body.code, 'AUTH_SERVICE_UNAVAILABLE');
    }
    assert.equal(databaseCalls, 0);
  } finally {
    User.findOne = originalFindOne;
    User.create = originalCreate;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
    if (previousGoogleClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = previousGoogleClientId;
  }
});
