const test = require('node:test');
const assert = require('node:assert/strict');

const {
  parseInteger,
  parseIntegerQuery,
  parseBoolean,
  parseNonEmptyString,
  parseOptionalString,
  parseOptionalInteger,
  parseOptionalBoolean,
  parseOptionalBodyFields,
} = require('../utils/requestValidation');

test('parseInteger accepts valid numbers, strings, boundaries and defaults', () => {
  assert.deepEqual(parseInteger('25', { min: 1, max: 100 }), { valid: true, value: 25, error: null });
  assert.deepEqual(parseInteger(1, { min: 1 }), { valid: true, value: 1, error: null });
  assert.deepEqual(parseInteger(100, { max: 100 }), { valid: true, value: 100, error: null });
  assert.deepEqual(parseInteger(undefined, { defaultValue: 10 }), { valid: true, value: 10, error: null });
  assert.deepEqual(parseIntegerQuery(' 42 ', { min: 1 }), { valid: true, value: 42, error: null });
});

test('parseInteger rejects missing, empty, negative, decimal and unsafe values', () => {
  assert.equal(parseInteger(undefined).valid, false);
  assert.equal(parseInteger('').valid, false);
  assert.equal(parseInteger(' -1 ', { min: 0 }).valid, false);
  assert.equal(parseInteger('12.5').valid, false);
  assert.equal(parseInteger(12.5).valid, false);
  assert.equal(parseInteger('9007199254740992').valid, false);
  assert.match(parseInteger('-1', { min: 0 }).error, /at least 0/);
  assert.match(parseInteger('101', { max: 100 }).error, /at most 100/);
});

test('parseBoolean accepts supported boolean representations', () => {
  for (const value of [true, 'true', 'TRUE', '1', 'yes', 'on']) {
    assert.deepEqual(parseBoolean(value), { valid: true, value: true, error: null });
  }
  for (const value of [false, 'false', 'FALSE', '0', 'no', 'off', 0]) {
    assert.deepEqual(parseBoolean(value), { valid: true, value: false, error: null });
  }
  assert.equal(parseBoolean(1).value, true);
  assert.equal(parseBoolean(undefined, { defaultValue: false }).value, false);
});

test('parseBoolean rejects missing, empty and invalid values', () => {
  assert.equal(parseBoolean(undefined).valid, false);
  assert.equal(parseBoolean('').valid, false);
  assert.equal(parseBoolean('maybe').valid, false);
  assert.equal(parseBoolean(2).valid, false);
  assert.match(parseBoolean('maybe', { name: 'familyFriendly' }).error, /familyFriendly/);
});

test('parseNonEmptyString trims and validates boundaries', () => {
  assert.deepEqual(parseNonEmptyString('  Goa  '), { valid: true, value: 'Goa', error: null });
  assert.deepEqual(parseNonEmptyString(undefined, { defaultValue: 'Any' }), { valid: true, value: 'Any', error: null });
  assert.equal(parseNonEmptyString('abc', { minLength: 4 }).valid, false);
  assert.equal(parseNonEmptyString('abcd', { maxLength: 3 }).valid, false);
  assert.equal(parseNonEmptyString('abcd', { minLength: 4, maxLength: 4 }).valid, true);
});

test('parseNonEmptyString rejects missing, empty, whitespace and non-string values', () => {
  assert.equal(parseNonEmptyString(undefined).valid, false);
  assert.equal(parseNonEmptyString(null).valid, false);
  assert.equal(parseNonEmptyString('').valid, false);
  assert.equal(parseNonEmptyString('   ').valid, false);
  assert.equal(parseNonEmptyString(42).valid, false);
});

test('optional string helper omits missing values and validates present values', () => {
  assert.deepEqual(parseOptionalString({}, 'category'), { valid: true, value: undefined, error: null });
  assert.deepEqual(parseOptionalString({ category: 'Nature' }, 'category'), { valid: true, value: 'Nature', error: null });
  assert.deepEqual(parseOptionalString({ category: '  Nature  ' }, 'category'), { valid: true, value: 'Nature', error: null });
  assert.equal(parseOptionalString({ category: '' }, 'category').valid, true);
  assert.equal(parseOptionalString({ category: '   ' }, 'category').valid, false);
  assert.equal(parseOptionalString({ category: 7 }, 'category').valid, false);
});

test('optional integer helper treats missing values safely and validates present values', () => {
  assert.deepEqual(parseOptionalInteger({}, 'limit', { defaultValue: 10 }), { valid: true, value: 10, error: null });
  assert.equal(parseOptionalInteger({ limit: '5' }, 'limit', { min: 1, max: 100 }).value, 5);
  assert.equal(parseOptionalInteger({ limit: '-1' }, 'limit', { min: 1 }).valid, false);
  assert.equal(parseOptionalInteger({ limit: '2.5' }, 'limit').valid, false);
});

test('optional boolean helper treats missing values safely and validates present values', () => {
  assert.deepEqual(parseOptionalBoolean({}, 'familyFriendly', { defaultValue: false }), { valid: true, value: false, error: null });
  assert.equal(parseOptionalBoolean({ familyFriendly: 'yes' }, 'familyFriendly').value, true);
  assert.equal(parseOptionalBoolean({ familyFriendly: 'maybe' }, 'familyFriendly').valid, false);
});

test('parseOptionalBodyFields normalizes multiple optional fields', () => {
  const parsed = parseOptionalBodyFields({
    category: '  Nature ',
    limit: '20',
    familyFriendly: 'true',
  }, {
    category: { type: 'string', maxLength: 50 },
    limit: { type: 'integer', min: 1, max: 100 },
    familyFriendly: { type: 'boolean' },
  });

  assert.equal(parsed.valid, true);
  assert.deepEqual(parsed.errors, []);
  assert.deepEqual(parsed.data, {
    category: 'Nature',
    limit: 20,
    familyFriendly: true,
  });
});

test('parseOptionalBodyFields reports every invalid optional field', () => {
  const parsed = parseOptionalBodyFields({
    category: '',
    limit: '-1',
    familyFriendly: 'maybe',
  }, {
    category: { type: 'string' },
    limit: { type: 'integer', min: 1 },
    familyFriendly: { type: 'boolean' },
  });

  assert.equal(parsed.valid, false);
  assert.equal(parsed.errors.length, 2);
  assert.deepEqual(parsed.errors.map((error) => error.field).sort(), ['familyFriendly', 'limit']);
});
