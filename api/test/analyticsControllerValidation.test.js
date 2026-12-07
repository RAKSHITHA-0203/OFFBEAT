const test = require('node:test');
const assert = require('node:assert/strict');
const User = require('../models/UserMySQL');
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
    { type: 'search', payload: { userId: 'x'.repeat(129) } },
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

test('analytics endpoint reports preference persistence failures without recording the event', async () => {
  const originalFindByPk = User.findByPk;
  const originalConsoleError = console.error;
  const initialCount = getSummary().totalEvents;
  User.findByPk = async () => ({
    preferences: { terms: [], categories: [], regions: [] },
    save: async () => {
      throw new Error('private database failure');
    },
  });
  console.error = () => {};

  try {
    const res = makeResponse();
    await analyticsController.trackEvent({
      body: {
        type: 'search',
        payload: { userId: 42, term: 'beach' },
      },
    }, res);

    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.body, {
      success: false,
      message: 'Failed to record analytics event',
      error: 'internal_error',
    });
    assert.equal(getSummary().totalEvents, initialCount);
  } finally {
    User.findByPk = originalFindByPk;
    console.error = originalConsoleError;
  }
});

test('analytics preference updates normalize malformed JSON and retain valid custom fields', async () => {
  const originalFindByPk = User.findByPk;
  const preferenceValues = [
    undefined,
    null,
    'unexpected-format',
    42,
    ['unexpected-array'],
    {
      savedPlaces: ['place-1'],
      terms: 'unexpected-list',
      categories: null,
    },
  ];

  try {
    for (const preferences of preferenceValues) {
      let saveCount = 0;
      const user = {
        preferences,
        async save() {
          saveCount += 1;
        },
      };
      User.findByPk = async () => user;

      const res = makeResponse();
      await analyticsController.trackEvent({
        body: {
          type: 'search',
          payload: { userId: 42, term: 'beach' },
        },
      }, res);

      assert.equal(res.statusCode, 200);
      assert.ok(Array.isArray(user.preferences.terms));
      assert.ok(user.preferences.terms.includes('beach'));
      assert.equal(saveCount, 1);
      if (preferences && !Array.isArray(preferences) && typeof preferences === 'object') {
        assert.deepEqual(user.preferences.savedPlaces, ['place-1']);
      }
    }
  } finally {
    User.findByPk = originalFindByPk;
  }
});
