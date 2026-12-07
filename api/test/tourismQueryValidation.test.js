const test = require('node:test');
const assert = require('node:assert/strict');

const tourismController = require('../controllers/tourismController');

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

test('tourism search rejects missing and whitespace-only queries', async () => {
  for (const query of [undefined, '   ']) {
    const response = mockResponse();
    await tourismController.searchDestinations(
      { query: { q: query } },
      response
    );
    assert.equal(response.statusCode, 400);
    assert.equal(response.body.success, false);
  }
});

test('tourism search rejects queries longer than 100 characters', async () => {
  const response = mockResponse();
  await tourismController.searchDestinations(
    { query: { q: 'a'.repeat(101) } },
    response
  );
  assert.equal(response.statusCode, 400);
  assert.match(response.body.message, /at most 100/);
});

test('tourism suggestions reject negative, decimal and excessive limits', async () => {
  for (const limit of ['-1', '2.5', '101']) {
    const response = mockResponse();
    await tourismController.getPrefixSuggestions(
      { query: { q: 'Go', limit } },
      response
    );
    assert.equal(response.statusCode, 400);
  }
});

test('tourism random destinations reject invalid limits', async () => {
  for (const limit of ['abc', '-5', '0', '101']) {
    const response = mockResponse();
    await tourismController.getRandomDestinations(
      { query: { limit } },
      response
    );
    assert.equal(response.statusCode, 400);
  }
});

test('tourism random destinations preserve default and bounded success behavior', async () => {
  for (const query of [{}, { limit: '5' }, { limit: '100' }]) {
    const response = mockResponse();
    await tourismController.getRandomDestinations({ query }, response);
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.ok(response.body.destinations.length <= 100);
  }
});

test('personalized tourism rejects invalid limits', async () => {
  for (const limit of [-1, 0, 101, '2.5', 'abc']) {
    const response = mockResponse();
    await tourismController.getPersonalizedDestinations(
      { body: { limit } },
      response
    );
    assert.equal(response.statusCode, 400);
  }
});

test('personalized tourism preserves valid default and bounded responses', async () => {
  for (const body of [{}, { limit: 10 }, { limit: 100 }]) {
    const response = mockResponse();
    await tourismController.getPersonalizedDestinations({ body }, response);
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.success, true);
    assert.ok(response.body.results.length <= 100);
  }
});

test('tourism endpoint errors retain stable response fields without internal details', async () => {
  const originalConsoleError = console.error;
  console.error = () => {};
  try {
    const response = mockResponse();
    const request = Object.defineProperty({}, 'params', {
      get() {
        throw new Error('private storage detail');
      },
    });
    await tourismController.getDestinationInfo(request, response);
    assert.equal(response.statusCode, 500);
    assert.equal(response.body.message, 'Error fetching destination info');
    assert.equal(response.body.error, 'internal_error');
    assert.equal(JSON.stringify(response.body).includes('private storage detail'), false);
  } finally {
    console.error = originalConsoleError;
  }
});
