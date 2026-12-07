const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Place = require('../models/Place');
const {
  addPlace,
  updatePlace,
  singlePlace,
  seedPlaces,
} = require('../controllers/placeController');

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

const withMongoReady = async (run) => {
  const originalReadyState = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  try {
    await run();
  } finally {
    mongoose.connection.readyState = originalReadyState;
  }
};

test('place creation rejects malformed fields before database writes', async () => {
  const originalCreate = Place.create;
  let createCalls = 0;
  Place.create = async () => {
    createCalls += 1;
    return {};
  };

  try {
    await withMongoReady(async () => {
      for (const body of [
        { title: ' ', address: 'Goa' },
        { title: 'Beach stay', address: 'Goa', addedPhotos: 'not-an-array' },
        { title: 'Beach stay', address: 'Goa', maxGuests: '1.5' },
        { title: 'Beach stay', address: 'Goa', maxGuests: 11 },
        { title: 'Beach stay', address: 'Goa', price: -1 },
        { title: 'Beach stay', address: 'Goa', perks: ['   '] },
      ]) {
        const res = makeResponse();
        await addPlace({ user: { id: 'owner-id' }, body }, res);
        assert.equal(res.statusCode, 400);
        assert.ok(Array.isArray(res.body.errors));
      }
    });
    assert.equal(createCalls, 0);
  } finally {
    Place.create = originalCreate;
  }
});

test('place creation trims and normalizes valid data without changing response shape', async () => {
  const originalCreate = Place.create;
  let savedData;
  Place.create = async (data) => {
    savedData = data;
    return { _id: 'place-id', ...data };
  };

  try {
    await withMongoReady(async () => {
      const res = makeResponse();
      await addPlace({
        user: { id: 'owner-id' },
        body: {
          title: ' Beach stay ',
          address: ' Goa ',
          addedPhotos: [' https://example.com/photo.jpg '],
          perks: [' WiFi '],
          maxGuests: '4',
          price: '1200',
        },
      }, res);

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.place._id, 'place-id');
      assert.equal(savedData.title, 'Beach stay');
      assert.equal(savedData.address, 'Goa');
      assert.deepEqual(savedData.photos, ['https://example.com/photo.jpg']);
      assert.deepEqual(savedData.perks, ['WiFi']);
      assert.equal(savedData.maxGuests, 4);
      assert.equal(savedData.price, 1200);
    });
  } finally {
    Place.create = originalCreate;
  }
});

test('place updates validate IDs, report missing records and enforce ownership', async () => {
  const originalFindById = Place.findById;

  try {
    await withMongoReady(async () => {
      const invalidRes = makeResponse();
      await updatePlace({
        user: { id: 'owner-id' },
        body: { id: 'invalid-id', title: 'Updated' },
      }, invalidRes);
      assert.equal(invalidRes.statusCode, 400);

      Place.findById = async () => null;
      const missingRes = makeResponse();
      await updatePlace({
        user: { id: 'owner-id' },
        body: { id: '507f1f77bcf86cd799439011', title: 'Updated' },
      }, missingRes);
      assert.equal(missingRes.statusCode, 404);

      Place.findById = async () => ({ owner: 'other-user' });
      const forbiddenRes = makeResponse();
      await updatePlace({
        user: { id: 'owner-id' },
        body: { id: '507f1f77bcf86cd799439011', title: 'Updated' },
      }, forbiddenRes);
      assert.equal(forbiddenRes.statusCode, 403);
    });

  } finally {
    Place.findById = originalFindById;
  }
});

test('single-place endpoint distinguishes malformed IDs from missing records', async () => {
  const originalFindById = Place.findById;
  try {
    await withMongoReady(async () => {
      const invalidRes = makeResponse();
      await singlePlace({ params: { id: 'invalid' } }, invalidRes);
      assert.equal(invalidRes.statusCode, 400);

      Place.findById = async () => null;
      const missingRes = makeResponse();
      await singlePlace({
        params: { id: '507f1f77bcf86cd799439011' },
      }, missingRes);
      assert.equal(missingRes.statusCode, 404);
      assert.deepEqual(missingRes.body, { message: 'Place not found' });
    });
  } finally {
    Place.findById = originalFindById;
  }
});

test('place seeding returns a stable error code on database failures', async () => {
  const originalCountDocuments = Place.countDocuments;
  const originalConsoleError = console.error;
  Place.countDocuments = async () => {
    throw new Error('private database connection detail');
  };
  console.error = () => {};
  try {
    await withMongoReady(async () => {
      const res = makeResponse();
      await seedPlaces({}, res);
      assert.equal(res.statusCode, 500);
      assert.deepEqual(res.body, {
        message: 'Internal server error while seeding',
        error: 'internal_error',
      });
    });
  } finally {
    Place.countDocuments = originalCountDocuments;
    console.error = originalConsoleError;
  }
});
