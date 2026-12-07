const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { notFoundHandler, apiErrorHandler } = require('../middlewares/apiErrors');

test('real API routes preserve validation, auth and JSON error response contracts', async (t) => {
  const app = express();
  app.use(express.json());
  app.use('/', require('../routes'));
  app.use('/api', require('../routes'));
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

  const anonymousGoogleLoginResponse = await fetch(`${baseUrl}/google-login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'victim@example.com' }),
  });
  assert.equal(anonymousGoogleLoginResponse.status, 400);
  assert.equal((await anonymousGoogleLoginResponse.json()).code, 'GOOGLE_ID_TOKEN_REQUIRED');

  const anonymousApiGoogleLoginResponse = await fetch(`${baseUrl}/api/google-login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'victim@example.com' }),
  });
  assert.equal(anonymousApiGoogleLoginResponse.status, 400);
  assert.equal((await anonymousApiGoogleLoginResponse.json()).code, 'GOOGLE_ID_TOKEN_REQUIRED');

  const anonymousGoogleLinkResponse = await fetch(`${baseUrl}/google-link`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ idToken: 'untrusted-token' }),
  });
  assert.equal(anonymousGoogleLinkResponse.status, 401);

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

  for (const body of [
    { rating: 'not-a-number' },
    { rating: 6 },
    { activities: 'hiking' },
    { season: [''] },
    { tourism_type: 'x'.repeat(101) },
  ]) {
    const invalidRecommendationResponse = await fetch(`${baseUrl}/recommend`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    assert.equal(invalidRecommendationResponse.status, 400);
    assert.equal((await invalidRecommendationResponse.json()).success, false);
  }

  const recommendationResponse = await fetch(`${baseUrl}/recommend`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ rating: 4.5, activities: ['hiking'], season: 'May' }),
  });
  assert.equal(recommendationResponse.status, 200);
  const recommendations = await recommendationResponse.json();
  assert.equal(recommendations.success, true);
  assert.equal(recommendations.count, recommendations.recommendations.length);

  const excessiveFiles = new FormData();
  for (let index = 0; index < 11; index += 1) {
    excessiveFiles.append('photos', new Blob(['image']), `image-${index}.jpg`);
  }
  const fileCountResponse = await fetch(`${baseUrl}/upload`, {
    method: 'POST',
    body: excessiveFiles,
  });
  assert.equal(fileCountResponse.status, 400);
  assert.deepEqual(await fileCountResponse.json(), {
    success: false,
    message: 'Invalid or excessive multipart upload',
  });

  const excessiveFile = new FormData();
  excessiveFile.append('photos', new Blob([new Uint8Array(10 * 1024 * 1024 + 1)]), 'large.jpg');
  const fileSizeResponse = await fetch(`${baseUrl}/upload`, {
    method: 'POST',
    body: excessiveFile,
  });
  assert.equal(fileSizeResponse.status, 413);
  assert.deepEqual(await fileSizeResponse.json(), {
    success: false,
    message: 'Uploaded file exceeds the 10 MB limit',
  });
});
