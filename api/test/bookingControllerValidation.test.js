const test = require('node:test');
const assert = require('node:assert/strict');
const Booking = require('../models/Booking');
const { createBookings } = require('../controllers/bookingController');

const validBody = {
  place: '507f1f77bcf86cd799439011',
  checkIn: '2027-01-10',
  checkOut: '2027-01-12',
  numOfGuests: '2',
  name: '  Traveler  ',
  phone: '  1234567890 ',
  price: '2500',
};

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

test('booking endpoint rejects invalid booking inputs without writing', async () => {
  const originalCreate = Booking.create;
  let createCalls = 0;
  Booking.create = async () => {
    createCalls += 1;
    return {};
  };

  try {
    const invalidRequests = [
      { ...validBody, place: { $ne: null } },
      { ...validBody, checkIn: 'not-a-date' },
      { ...validBody, checkOut: '2027-01-10' },
      { ...validBody, numOfGuests: '1.5' },
      { ...validBody, numOfGuests: 0 },
      { ...validBody, name: '   ' },
      { ...validBody, phone: 123 },
      { ...validBody, price: Infinity },
    ];

    for (const body of invalidRequests) {
      const res = makeResponse();
      await createBookings({ user: { id: 'user-id' }, body }, res);
      assert.equal(res.statusCode, 400);
      assert.equal(typeof res.body.message, 'string');
    }

    assert.equal(createCalls, 0);
  } finally {
    Booking.create = originalCreate;
  }
});

test('booking endpoint normalizes valid booking fields and preserves response shape', async () => {
  const originalCreate = Booking.create;
  let savedData;
  Booking.create = async (data) => {
    savedData = data;
    return { _id: 'booking-id', ...data };
  };

  try {
    const res = makeResponse();
    await createBookings({ user: { id: 'user-id' }, body: validBody }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.booking._id, 'booking-id');
    assert.equal(savedData.numOfGuests, 2);
    assert.equal(savedData.name, 'Traveler');
    assert.equal(savedData.phone, '1234567890');
    assert.equal(savedData.price, 2500);
    assert.ok(savedData.checkIn instanceof Date);
    assert.ok(savedData.checkOut instanceof Date);
  } finally {
    Booking.create = originalCreate;
  }
});

test('booking endpoint returns unauthorized when user context is missing', async () => {
  const res = makeResponse();
  await createBookings({ body: validBody }, res);
  assert.equal(res.statusCode, 401);
});
