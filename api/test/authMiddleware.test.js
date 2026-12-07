const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const User = require('../models/UserMySQL');
const { isLoggedIn } = require('../middlewares/user');

const makeRequest = (token) => ({
  cookies: {},
  header: (name) => name === 'Authorization' && token ? `Bearer ${token}` : undefined,
});

const makeResponse = () => ({
  statusCode: 200,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('authentication reports missing JWT configuration as a service error', async () => {
  const previousSecret = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;
  try {
    const res = makeResponse();
    await isLoggedIn(makeRequest('signed-token'), res, () => {});
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.success, false);
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

test('authentication rejects invalid claims and tokens without querying users', async () => {
  const previousSecret = process.env.JWT_SECRET;
  const originalFindByPk = User.findByPk;
  const secret = 'middleware-test-secret';
  process.env.JWT_SECRET = secret;
  let queries = 0;
  User.findByPk = async () => {
    queries += 1;
    return null;
  };
  try {
    for (const token of [
      'not-a-token',
      jwt.sign({ id: { $ne: null } }, secret),
      jwt.sign({}, secret),
    ]) {
      const res = makeResponse();
      await isLoggedIn(makeRequest(token), res, () => {});
      assert.equal(res.statusCode, 401);
    }
    assert.equal(queries, 0);
  } finally {
    User.findByPk = originalFindByPk;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

test('authentication rejects expired JWTs without querying users', async () => {
  const previousSecret = process.env.JWT_SECRET;
  const originalFindByPk = User.findByPk;
  const secret = 'middleware-test-secret';
  let queries = 0;
  process.env.JWT_SECRET = secret;
  User.findByPk = async () => {
    queries += 1;
    return null;
  };
  try {
    const token = jwt.sign(
      { id: 12, exp: Math.floor(Date.now() / 1000) - 1 },
      secret,
    );
    const res = makeResponse();
    await isLoggedIn(makeRequest(token), res, () => {});
    assert.equal(res.statusCode, 401);
    assert.equal(queries, 0);
  } finally {
    User.findByPk = originalFindByPk;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

test('authentication passes database failures to the API error handler', async () => {
  const previousSecret = process.env.JWT_SECRET;
  const originalFindByPk = User.findByPk;
  const secret = 'middleware-test-secret';
  const databaseError = new Error('database unavailable');
  process.env.JWT_SECRET = secret;
  User.findByPk = async () => {
    throw databaseError;
  };
  try {
    let forwarded;
    await isLoggedIn(makeRequest(jwt.sign({ id: 12 }, secret)), makeResponse(), (error) => {
      forwarded = error;
    });
    assert.equal(forwarded, databaseError);
  } finally {
    User.findByPk = originalFindByPk;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

test('authentication loads the user and continues for a valid token', async () => {
  const previousSecret = process.env.JWT_SECRET;
  const originalFindByPk = User.findByPk;
  const secret = 'middleware-test-secret';
  const user = { id: 12 };
  process.env.JWT_SECRET = secret;
  User.findByPk = async (id) => (id === 12 ? user : null);
  try {
    const req = makeRequest(jwt.sign({ id: 12 }, secret));
    const res = makeResponse();
    let continued = false;
    await isLoggedIn(req, res, () => {
      continued = true;
    });
    assert.equal(continued, true);
    assert.equal(req.user, user);
  } finally {
    User.findByPk = originalFindByPk;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});
