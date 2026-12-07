const test = require('node:test');
const assert = require('node:assert/strict');
const { notFoundHandler, apiErrorHandler } = require('../middlewares/apiErrors');

const makeResponse = (headersSent = false) => ({
  headersSent,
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

test('not-found handler returns a consistent JSON response', () => {
  const res = makeResponse();
  notFoundHandler({}, res);
  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.body, { success: false, message: 'Route not found' });
});

test('error handler sanitizes parser and server errors', () => {
  const malformedJson = makeResponse();
  apiErrorHandler({ status: 400, type: 'entity.parse.failed', message: 'internal parser details' }, {}, malformedJson, () => {});
  assert.equal(malformedJson.statusCode, 400);
  assert.deepEqual(malformedJson.body, { success: false, message: 'Invalid JSON request body' });

  const serverError = makeResponse();
  apiErrorHandler({ status: 500, message: 'database password details' }, {}, serverError, () => {});
  assert.equal(serverError.statusCode, 500);
  assert.deepEqual(serverError.body, { success: false, message: 'Internal server error' });
});

test('error handler delegates after headers have been sent', () => {
  const res = makeResponse(true);
  let delegated;
  const error = new Error('late error');
  apiErrorHandler(error, {}, res, (nextError) => {
    delegated = nextError;
  });
  assert.equal(delegated, error);
});
