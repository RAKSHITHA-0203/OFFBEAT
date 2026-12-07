const test = require('node:test');
const assert = require('node:assert/strict');
const Place = require('../models/Place');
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
