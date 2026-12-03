const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  parseJsonText,
  validateDataset,
  readValidatedJsonFile,
} = require('../utils/datasetValidation');

test('handles UTF-8 BOM in JSON text', () => {
  const parsed = parseJsonText('\uFEFF[{"id":"AP001","name":"Araku Valley","state":"Andhra Pradesh"}]');
  assert.equal(parsed[0].id, 'AP001');
});

test('reports malformed JSON without throwing', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'offbeat-dataset-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const filePath = path.join(dir, 'malformed.json');
  fs.writeFileSync(filePath, '[{"id":"BROKEN"', 'utf8');

  const result = readValidatedJsonFile(filePath, { source: 'malformed.json' });

  assert.equal(result.valid, false);
  assert.deepEqual(result.records, []);
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /malformed JSON/);
});

test('detects duplicate IDs and retains every record', () => {
  const result = validateDataset({
    records: [
      { id: 'AP001', name: 'Araku Valley', state: 'Andhra Pradesh' },
      { id: 'ap001', name: 'Araku Duplicate', state: 'Andhra Pradesh' },
    ],
    requiredFields: ['id', 'name', 'state'],
    source: 'duplicates.json',
  });

  assert.equal(result.valid, true);
  assert.equal(result.records.length, 2);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /duplicate ID "ap001"/i);
});

test('reports missing fields while preserving the record', () => {
  const result = validateDataset({
    records: [{ id: 'AP001', name: '', state: 'Andhra Pradesh' }],
    requiredFields: ['id', 'name', 'state'],
    source: 'missing-fields.json',
  });

  assert.equal(result.valid, true);
  assert.equal(result.records.length, 1);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /missing required field "name"/);
});

test('accepts a valid array dataset', () => {
  const result = validateDataset({
    records: [{ id: 'AP001', name: 'Araku Valley', state: 'Andhra Pradesh' }],
    requiredFields: ['id', 'name', 'state'],
    source: 'valid.json',
  });

  assert.equal(result.valid, true);
  assert.equal(result.records.length, 1);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
});

test('validates existing hidden-place datasets', () => {
  const root = path.resolve(__dirname, '../..');
  const states = readValidatedJsonFile(path.join(root, 'dataset', 'hidden_places_states.json'), {
    requiredFields: ['id', 'name', 'state'],
    source: 'hidden_places_states.json',
  });
  const territories = readValidatedJsonFile(path.join(root, 'dataset', 'hidden_places_territories.json'), {
    requiredFields: ['id', 'name', 'state'],
    source: 'hidden_places_territories.json',
  });

  assert.equal(states.valid, true);
  assert.equal(territories.valid, true);
  assert.ok(states.records.length > 0);
  assert.ok(territories.records.length > 0);
});
