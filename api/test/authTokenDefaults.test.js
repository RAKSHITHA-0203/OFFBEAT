const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const MongoUser = require('../models/User');
const MySQLUser = require('../models/UserMySQL');
const userController = require('../controllers/userController');
const cookieToken = require('../utils/cookieToken');
const {
  DEFAULT_COOKIE_TIME_DAYS,
  DEFAULT_JWT_EXPIRY_SECONDS,
  getCookieTimeDays,
  getJwtExpirySeconds,
} = require('../utils/authTokenConfig');

const setEnvironmentValue = (key, value) => {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
};

const makeResponse = () => ({
  statusCode: undefined,
  body: undefined,
  cookieOptions: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  cookie(name, token, options) {
    assert.equal(name, 'token');
    assert.equal(token, 'test-token');
    this.cookieOptions = options;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('JWT expiry accepts valid durations and defaults missing or invalid values to seven days', () => {
  const previousExpiry = process.env.JWT_EXPIRY;
  const cases = [
    [undefined, DEFAULT_JWT_EXPIRY_SECONDS],
    ['2h', 2 * 60 * 60],
    ['1.5 days', Math.floor(1.5 * 24 * 60 * 60)],
    ['', DEFAULT_JWT_EXPIRY_SECONDS],
    ['not-a-duration', DEFAULT_JWT_EXPIRY_SECONDS],
    ['-1d', DEFAULT_JWT_EXPIRY_SECONDS],
    ['0s', DEFAULT_JWT_EXPIRY_SECONDS],
    ['Infinity', DEFAULT_JWT_EXPIRY_SECONDS],
    ['0.1ms', DEFAULT_JWT_EXPIRY_SECONDS],
  ];

  try {
    for (const [value, expected] of cases) {
      setEnvironmentValue('JWT_EXPIRY', value);
      assert.equal(getJwtExpirySeconds(), expected, `JWT_EXPIRY=${value}`);
    }
  } finally {
    setEnvironmentValue('JWT_EXPIRY', previousExpiry);
  }
});

test('all JWT token generators apply the same expiry validation', async () => {
  const originalSign = jwt.sign;
  const originalFindOne = MySQLUser.findOne;
  const previousSecret = process.env.JWT_SECRET;
  const previousExpiry = process.env.JWT_EXPIRY;
  const previousConsoleError = console.error;
  const cases = [
    [undefined, DEFAULT_JWT_EXPIRY_SECONDS],
    ['2h', 2 * 60 * 60],
    ['invalid', DEFAULT_JWT_EXPIRY_SECONDS],
  ];
  let observedExpiries = [];
  let emailIndex = 0;

  process.env.JWT_SECRET = 'token-default-test-secret';
  MySQLUser.findOne = async () => {
    throw new Error('force demo-user token path');
  };
  jwt.sign = (payload, secret, options) => {
    observedExpiries.push(options.expiresIn);
    return 'test-token';
  };
  console.error = () => {};

  try {
    for (const [value, expected] of cases) {
      setEnvironmentValue('JWT_EXPIRY', value);
      observedExpiries = [];
      assert.equal(MySQLUser.prototype.getJwtToken.call({ id: 42 }), 'test-token');
      assert.equal(MongoUser.prototype.getJwtToken.call({ _id: 42 }), 'test-token');

      const response = makeResponse();
      await userController.register({
        body: {
          name: 'Token Test',
          email: `token-test-${Date.now()}-${emailIndex++}@example.com`,
          password: 'valid-password',
        },
      }, response);
      assert.equal(response.statusCode, 200);
      assert.equal(response.body.success, true);
      assert.deepEqual(observedExpiries, [expected, expected, expected]);
    }
  } finally {
    jwt.sign = originalSign;
    MySQLUser.findOne = originalFindOne;
    console.error = previousConsoleError;
    setEnvironmentValue('JWT_SECRET', previousSecret);
    setEnvironmentValue('JWT_EXPIRY', previousExpiry);
  }
});

test('cookie expiry defaults for missing, zero, negative, non-numeric and non-finite settings', () => {
  const previousCookieTime = process.env.COOKIE_TIME;
  const invalidValues = [
    undefined,
    '0',
    '-1',
    'not-a-number',
    'Infinity',
    '-Infinity',
    'NaN',
    '1e309',
  ];
  const user = { getJwtToken: () => 'test-token' };

  try {
    for (const value of invalidValues) {
      setEnvironmentValue('COOKIE_TIME', value);
      assert.equal(getCookieTimeDays(), DEFAULT_COOKIE_TIME_DAYS);

      const response = makeResponse();
      const before = Date.now();
      cookieToken(user, response);
      const expectedExpiry = before + DEFAULT_COOKIE_TIME_DAYS * 24 * 60 * 60 * 1000;
      assert.ok(response.cookieOptions.expires.getTime() >= expectedExpiry);
    }

    process.env.COOKIE_TIME = '2.5';
    assert.equal(getCookieTimeDays(), 2.5);
    const response = makeResponse();
    const before = Date.now();
    cookieToken(user, response);
    const expectedExpiry = before + 2.5 * 24 * 60 * 60 * 1000;
    assert.ok(response.cookieOptions.expires.getTime() >= expectedExpiry);
  } finally {
    setEnvironmentValue('COOKIE_TIME', previousCookieTime);
  }
});
