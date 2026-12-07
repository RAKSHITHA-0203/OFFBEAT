const test = require('node:test');
const assert = require('node:assert/strict');
const Place = require('../models/Place');
const User = require('../models/UserMySQL');
const analyticsService = require('../services/analyticsService');
const recommendationController = require('../controllers/recommendationController');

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

test('similar recommendations reject invalid IDs and limits before querying', async () => {
  const originalFindById = Place.findById;
  let queries = 0;
  Place.findById = async () => {
    queries += 1;
    return null;
  };
  try {
    for (const request of [
      { params: { id: 'bad-id' }, query: { limit: '6' } },
      { params: { id: '507f1f77bcf86cd799439011' }, query: { limit: '-1' } },
      { params: { id: '507f1f77bcf86cd799439011' }, query: { limit: '1.5' } },
      { params: { id: '507f1f77bcf86cd799439011' }, query: { limit: '21' } },
    ]) {
      const res = makeResponse();
      await recommendationController.getSimilarProperties(request, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(queries, 0);
  } finally {
    Place.findById = originalFindById;
  }
});

test('similar recommendations return 404 for a valid but missing ID', async () => {
  const originalFindById = Place.findById;
  Place.findById = async () => null;
  try {
    const res = makeResponse();
    await recommendationController.getSimilarProperties({
      params: { id: '507f1f77bcf86cd799439011' },
      query: {},
    }, res);
    assert.equal(res.statusCode, 404);
    assert.deepEqual(res.body, { error: 'Property not found' });
  } finally {
    Place.findById = originalFindById;
  }
});

test('trending recommendations enforce positive bounded limits', async () => {
  const originalAggregate = Place.aggregate;
  let pipeline;
  Place.aggregate = async (value) => {
    pipeline = value;
    return [{ _id: 'one' }];
  };
  try {
    const invalidRes = makeResponse();
    await recommendationController.getTrending({ query: { limit: '51' } }, invalidRes);
    assert.equal(invalidRes.statusCode, 400);

    const validRes = makeResponse();
    await recommendationController.getTrending({ query: { limit: '7' } }, validRes);
    assert.equal(validRes.statusCode, 200);
    assert.equal(pipeline[1].$limit, 7);
    assert.equal(validRes.body.count, 1);
  } finally {
    Place.aggregate = originalAggregate;
  }
});

test('interaction tracking rejects unknown actions and malformed place IDs', async () => {
  const invalidAction = makeResponse();
  await recommendationController.trackInteraction({
    body: { action: 'delete' },
  }, invalidAction);
  assert.equal(invalidAction.statusCode, 400);

  const invalidId = makeResponse();
  await recommendationController.trackInteraction({
    body: { action: 'view', placeId: { $ne: null } },
  }, invalidId);
  assert.equal(invalidId.statusCode, 400);
});

test('interaction tracking persists user interactions and reports database failures', async () => {
  const originalFindByPk = User.findByPk;
  const originalConsoleError = console.error;
  let savedPreferences;
  User.findByPk = async () => ({
    preferences: { terms: [], categories: [], regions: [] },
    save: async function() {
      savedPreferences = this.preferences;
    },
  });
  console.error = () => {};

  try {
    const successResponse = makeResponse();
    await recommendationController.trackInteraction({
      body: {
        action: 'view',
        placeId: '507f1f77bcf86cd799439011',
      },
      user: { id: 42 },
    }, successResponse);
    assert.deepEqual(successResponse.body, { success: true });
    assert.deepEqual(savedPreferences.interactions, [{
      action: 'view',
      placeId: '507f1f77bcf86cd799439011',
      timestamp: savedPreferences.updatedAt,
    }]);

    User.findByPk = async () => ({
      preferences: {},
      save: async () => {
        throw new Error('database persistence unavailable');
      },
    });
    const failedResponse = makeResponse();
    await recommendationController.trackInteraction({
      body: {
        action: 'favorite',
        placeId: '507f1f77bcf86cd799439011',
      },
      user: { id: 42 },
    }, failedResponse);
    assert.equal(failedResponse.statusCode, 500);
    assert.deepEqual(failedResponse.body, { error: 'Failed to track interaction' });
  } finally {
    User.findByPk = originalFindByPk;
    console.error = originalConsoleError;
  }
});

test('interaction tracking fails when the database user no longer exists', async () => {
  const originalFindByPk = User.findByPk;
  const originalConsoleError = console.error;
  const initialEventCount = analyticsService.getEvents().length;
  User.findByPk = async () => null;
  console.error = () => {};

  try {
    const response = makeResponse();
    await recommendationController.trackInteraction({
      body: {
        action: 'view',
        placeId: '507f1f77bcf86cd799439011',
      },
      user: { id: 404 },
    }, response);

    assert.equal(response.statusCode, 500);
    assert.deepEqual(response.body, { error: 'Failed to track interaction' });
    assert.equal(analyticsService.getEvents().length, initialEventCount);
  } finally {
    User.findByPk = originalFindByPk;
    console.error = originalConsoleError;
  }
});

test('interaction persistence normalizes malformed preferences and preserves valid fields', async () => {
  const originalFindByPk = User.findByPk;
  const initialPreferences = [
    undefined,
    null,
    'unexpected-format',
    42,
    ['unexpected-array'],
    {
      savedPlaces: ['place-1'],
      terms: ['nature'],
      interactions: 'unexpected-list',
    },
  ];

  try {
    for (const preferences of initialPreferences) {
      const user = {
        preferences,
        async save() {},
      };
      User.findByPk = async () => user;

      const response = makeResponse();
      await recommendationController.trackInteraction({
        body: { action: 'favorite' },
        user: { id: 42 },
      }, response);

      assert.deepEqual(response.body, { success: true });
      assert.equal(Array.isArray(user.preferences.interactions), true);
      assert.equal(user.preferences.interactions.length, 1);
      assert.equal(user.preferences.interactions[0].action, 'favorite');
      if (preferences && !Array.isArray(preferences) && typeof preferences === 'object') {
        assert.deepEqual(user.preferences.savedPlaces, ['place-1']);
        assert.deepEqual(user.preferences.terms, ['nature']);
      }
    }
  } finally {
    User.findByPk = originalFindByPk;
  }
});
