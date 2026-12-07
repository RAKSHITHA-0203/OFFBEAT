const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { notFoundHandler, apiErrorHandler } = require('../middlewares/apiErrors');

test('real API routes preserve validation, auth and JSON error response contracts', async (t) => {
  const app = express();
  app.use(express.json());
  app.use('/', require('../routes'));
  app.use(notFoundHandler);
  app.use(apiErrorHandler);

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const invalidChatResponse = await fetch(`${baseUrl}/chatbot/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message: { $ne: null } }),
  });
  assert.equal(invalidChatResponse.status, 400);
  const invalidChat = await invalidChatResponse.json();
  assert.equal(typeof invalidChat.error, 'string');

  const unauthorizedBookingResponse = await fetch(`${baseUrl}/create-booking`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(unauthorizedBookingResponse.status, 401);
  assert.equal((await unauthorizedBookingResponse.json()).success, false);

  const malformedJsonResponse = await fetch(`${baseUrl}/chatbot/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"message":',
  });
  assert.equal(malformedJsonResponse.status, 400);
  assert.deepEqual(await malformedJsonResponse.json(), {
    success: false,
    message: 'Invalid JSON request body',
  });

  const missingRouteResponse = await fetch(`${baseUrl}/route-that-does-not-exist`);
  assert.equal(missingRouteResponse.status, 404);
  assert.deepEqual(await missingRouteResponse.json(), {
    success: false,
    message: 'Route not found',
  });
});
