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

test('Google login validates email and optional profile fields', async () => {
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
