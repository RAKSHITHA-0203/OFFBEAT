const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadFallbackDataset } = require('../utils/mlModel');

test('ML fallback loader accepts supported datasets and rejects malformed or empty data', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'offbeat-ml-fallback-'));
  const filePath = path.join(tempDir, 'places.json');
  try {
    fs.writeFileSync(filePath, JSON.stringify({
      places: [{ id: 'TEST001', name: 'Test place', state: 'Test state' }],
    }));
    assert.deepEqual(loadFallbackDataset(filePath), [
      { id: 'TEST001', name: 'Test place', state: 'Test state' },
    ]);

    fs.writeFileSync(filePath, '{invalid');
    assert.throws(() => loadFallbackDataset(filePath), /invalid or empty/);

    fs.writeFileSync(filePath, '[]');
    assert.throws(() => loadFallbackDataset(filePath), /invalid or empty/);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
