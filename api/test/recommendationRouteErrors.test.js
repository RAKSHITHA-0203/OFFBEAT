const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { getModel } = require('../utils/mlModel');
const { notFoundHandler, apiErrorHandler } = require('../middlewares/apiErrors');

test('recommendation route hides internal model error details', async (t) => {
  const model = getModel();
  const originalGetRecommendations = model.getRecommendations;
  const originalConsoleError = console.error;
  model.getRecommendations = () => {
    throw new Error('private model file path');
  };
  console.error = () => {};

  const app = express();
  app.use(express.json());
  app.use('/', require('../routes'));
  app.use(notFoundHandler);
  app.use(apiErrorHandler);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve) => {
    server.close(() => resolve());
    model.getRecommendations = originalGetRecommendations;
    console.error = originalConsoleError;
  }));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/recommend`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ rating: 4 }),
  });
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    success: false,
    message: 'Failed to generate recommendations',
    error: 'internal_error',
  });
});
