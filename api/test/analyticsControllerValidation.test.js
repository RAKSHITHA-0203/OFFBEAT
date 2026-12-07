const test = require('node:test');
const assert = require('node:assert/strict');
const analyticsController = require('../controllers/analyticsController');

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

const getSummary = () => {
  const res = makeResponse();
  analyticsController.getSummary({}, res);
  return res.body;
};

test('analytics endpoint rejects invalid event and metadata payloads without recording them', async () => {
  const initialCount = getSummary().totalEvents;
  const invalidEvents = [
    {},
    { type: '   ', payload: {} },
    { type: 'search', payload: [] },
    { type: 'search', payload: { term: { $ne: null } } },
    { type: 'search', payload: { userId: { $ne: null } } },
    { type: 'search', payload: {}, sessionId: 'x'.repeat(101) },
    { type: 'search', payload: { value: 'x'.repeat(20001) } },
  ];

  for (const body of invalidEvents) {
    const res = makeResponse();
    await analyticsController.trackEvent({ body }, res);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
  }
  assert.equal(getSummary().totalEvents, initialCount);
});

test('analytics endpoint records valid events using the established response shape', async () => {
  const res = makeResponse();
  await analyticsController.trackEvent({
    body: {
      type: 'search',
      payload: { term: '  hidden valley  ', results: 3 },
      path: ' /search ',
      sessionId: 'session-123',
    },
  }, res);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { success: true });

  const summary = getSummary();
  assert.equal(summary.searches, 1);
  assert.equal(summary.topDestinations[0].label, 'hidden valley');
  assert.equal(summary.recentEvents[0].path, '/search');
});
