const test = require('node:test');
const assert = require('node:assert/strict');
const { getMlHealth } = require('../controllers/mlHealthController');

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

const withEnvironment = async (url, run) => {
  const previousHealthUrl = process.env.ML_API_HEALTH_URL;
  const previousApiUrl = process.env.ML_API_URL;
  const previousFetch = global.fetch;
  process.env.ML_API_HEALTH_URL = url;
  delete process.env.ML_API_URL;
  try {
    await run();
  } finally {
    if (previousHealthUrl === undefined) delete process.env.ML_API_HEALTH_URL;
    else process.env.ML_API_HEALTH_URL = previousHealthUrl;
    if (previousApiUrl === undefined) delete process.env.ML_API_URL;
    else process.env.ML_API_URL = previousApiUrl;
    global.fetch = previousFetch;
  }
};

test('ML health endpoint rejects unsupported and credential-bearing URLs without fetching', async () => {
  await withEnvironment('file:///etc/passwd', async () => {
    let fetchCalls = 0;
    global.fetch = async () => {
      fetchCalls += 1;
    };
    const res = makeResponse();
    await getMlHealth({}, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.online, false);
    assert.equal(res.body.reason, 'invalid_health_url');
    assert.equal(res.body.checked_url, null);
    assert.equal(fetchCalls, 0);
  });

  await withEnvironment('https://user:pass@ml.example/health', async () => {
    const res = makeResponse();
    await getMlHealth({}, res);
    assert.equal(res.body.reason, 'invalid_health_url');
  });
});

test('ML health endpoint appends health and omits query secrets from diagnostics', async () => {
  await withEnvironment('https://ml.example/base?token=test-token', async () => {
    let requestedUrl;
    global.fetch = async (url) => {
      requestedUrl = url;
      return {
        ok: true,
        status: 200,
        json: async () => ({ status: 'ok' }),
      };
    };

    const res = makeResponse();
    await getMlHealth({}, res);
    assert.equal(res.body.online, true);
    assert.equal(requestedUrl, 'https://ml.example/base/health?token=test-token');
    assert.equal(res.body.checked_url, 'https://ml.example/base/health');
    assert.equal(JSON.stringify(res.body).includes('test-token'), false);
    assert.deepEqual(res.body.details, { status: 'ok' });
  });
});
