const test = require('node:test');
const assert = require('node:assert/strict');
const chatbotController = require('../controllers/chatbotController');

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

test('chat endpoint rejects malformed message, session and personalization values', () => {
  const invalidRequests = [
    { message: '   ' },
    { message: 'hello', sessionId: '   ' },
    { message: 'hello', sessionId: 'x'.repeat(101) },
    { message: 'hello', personalization: [] },
    { message: 'hello', personalization: { regions: 'north' } },
    { message: 'hello', personalization: { categories: [''] } },
    { message: 'x'.repeat(2001) },
  ];

  for (const body of invalidRequests) {
    const res = makeResponse();
    chatbotController.chat({ body }, res);
    assert.equal(res.statusCode, 400);
    assert.equal(typeof res.body.error, 'string');
    assert.equal(typeof res.body.response, 'string');
  }
});

test('chat endpoint preserves valid chatbot response shape', () => {
  const res = makeResponse();
  chatbotController.chat({
    body: {
      message: 'hello',
      sessionId: 'test-session',
      personalization: { regions: ['North'], categories: ['Nature'] },
    },
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(typeof res.body.response, 'string');
  assert.equal(typeof res.body.category, 'string');
  assert.ok(Array.isArray(res.body.suggestions));
});

test('clear-context rejects malformed session IDs and accepts a valid session', () => {
  const invalidRes = makeResponse();
  chatbotController.clearContext({ body: { sessionId: 7 } }, invalidRes);
  assert.equal(invalidRes.statusCode, 400);

  const validRes = makeResponse();
  chatbotController.clearContext({ body: { sessionId: ' test-session ' } }, validRes);
  assert.equal(validRes.statusCode, 200);
  assert.deepEqual(validRes.body, { success: true });
});

test('chatbot evicts the least-recently-used context at its memory bound', () => {
  chatbotController.clearContext({ body: {} }, makeResponse());
  for (let index = 0; index < 1005; index += 1) {
    chatbotController.chat({
      body: { message: 'hello', sessionId: `bounded-session-${index}` },
    }, makeResponse());
  }

  const stats = makeResponse();
  chatbotController.getStats({}, stats);
  assert.equal(stats.body.activeContexts, 1000);
});
