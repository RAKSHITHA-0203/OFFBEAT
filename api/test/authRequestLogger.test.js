const test = require('node:test');
const assert = require('node:assert/strict');
const authRequestLogger = require('../middlewares/authRequestLogger');

test('auth request logging never writes email addresses or request credentials', () => {
  const originalConsoleLog = console.log;
  const messages = [];
  console.log = (message) => messages.push(message);
  try {
    let continued = false;
    authRequestLogger({
      method: 'POST',
      path: '/login',
      body: { email: 'person@example.com', password: 'not-for-logs' },
    }, {}, () => {
      continued = true;
    });

    assert.equal(continued, true);
    assert.equal(messages.length, 1);
    assert.equal(messages[0], '[AUTH] POST /login');
    assert.equal(messages[0].includes('person@example.com'), false);
    assert.equal(messages[0].includes('not-for-logs'), false);
  } finally {
    console.log = originalConsoleLog;
  }
});
