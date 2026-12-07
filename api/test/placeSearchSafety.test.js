const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Place = require('../models/Place');
const { getPlaces, searchPlaces } = require('../controllers/placeController');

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

const withMongoMocks = async (find, run) => {
  const readyState = mongoose.connection.readyState;
  const originalFind = Place.find;
  mongoose.connection.readyState = 1;
  Place.find = find;
  try {
    await run();
  } finally {
    Place.find = originalFind;
    mongoose.connection.readyState = readyState;
  }
};

test('place filters treat regex metacharacters as literal search text', async () => {
  let filter;
  await withMongoMocks(async (value) => {
    filter = value;
    return [];
  }, async () => {
    const res = makeResponse();
    await getPlaces({ query: { region: '.*' } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(filter.$or[0].region.$regex, '\\.\\*');
    assert.equal(filter.$or[1].address.$regex, '\\.\\*');
  });
});

test('place search escapes regex syntax and maintains the list response contract', async () => {
  let filter;
  await withMongoMocks(async (value) => {
    filter = value;
    return [];
  }, async () => {
    const res = makeResponse();
    await searchPlaces({ params: { key: 'Goa.*' } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(filter.$or[0].address.$regex, 'Goa\\.\\*');
    assert.ok(Array.isArray(res.body));
  });
});

test('place filters reject operator objects, excessive values and invalid ratings', async () => {
  const cases = [
    { region: { $ne: null } },
    { category: 'x'.repeat(101) },
    { rating: 'NaN' },
    { familyFriendly: 'sometimes' },
  ];
  for (const query of cases) {
    const res = makeResponse();
    await getPlaces({ query }, res);
    assert.equal(res.statusCode, 400);
  }
});

test('place search rejects overlong terms before querying', async () => {
  const res = makeResponse();
  await searchPlaces({ params: { key: 'x'.repeat(101) } }, res);
  assert.equal(res.statusCode, 400);
});
