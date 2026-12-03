const test = require('node:test');
const assert = require('node:assert/strict');

const datasetController = require('../controllers/datasetController');

const mockResponse = () => {
  const response = {
    statusCode: 200,
    body: null,
  };
  response.status = (statusCode) => {
    response.statusCode = statusCode;
    return response;
  };
  response.json = (body) => {
    response.body = body;
    return response;
  };
  return response;
};

test('hidden-place endpoint preserves default pagination response', async () => {
  const response = mockResponse();
  await datasetController.getHiddenPlaces({ query: {} }, response);

  assert.equal(response.statusCode, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.limit, 60);
  assert.equal(response.body.offset, 0);
});

test('hidden-place endpoint rejects invalid limit values', async () => {
  for (const limit of ['0', '-1', '2.5', '501', 'abc']) {
    const response = mockResponse();
    await datasetController.getHiddenPlaces({ query: { limit } }, response);
    assert.equal(response.statusCode, 400);
  }
});

test('hidden-place endpoint rejects invalid offset values', async () => {
  for (const offset of ['-1', '1.5', '100001', 'abc']) {
    const response = mockResponse();
    await datasetController.getHiddenPlaces({ query: { offset } }, response);
    assert.equal(response.statusCode, 400);
  }
});

test('hidden-place endpoint rejects invalid boolean and long string values', async () => {
  for (const query of [
    { onlyWithImages: 'maybe' },
    { q: 'a'.repeat(101) },
    { region: 'b'.repeat(101) },
  ]) {
    const response = mockResponse();
    await datasetController.getHiddenPlaces({ query }, response);
    assert.equal(response.statusCode, 400);
  }
});

test('hidden-place endpoint accepts supported boolean representations', async () => {
  for (const onlyWithImages of ['true', 'false', '1', '0', 'yes', 'no']) {
    const response = mockResponse();
    await datasetController.getHiddenPlaces({ query: { onlyWithImages } }, response);
    assert.equal(response.statusCode, 200);
  }
});
