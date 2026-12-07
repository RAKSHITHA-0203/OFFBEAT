const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { getCategoryImages } = require('../controllers/datasetController');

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

test('category image lookup resolves traversal-like names only under its asset root', async () => {
  const originalExistsSync = fs.existsSync;
  const checkedPaths = [];
  fs.existsSync = (filePath) => {
    checkedPaths.push(path.resolve(filePath));
    return originalExistsSync(filePath);
  };
  try {
    const res = makeResponse();
    await getCategoryImages({ params: { category: '../../../../api/data' } }, res);

    const categoryRoot = path.resolve(
      __dirname,
      '../../client/public/assets/raw-dataset',
    );
    const checkedCategoryPath = checkedPaths[checkedPaths.length - 1];
    const relativePath = path.relative(categoryRoot, checkedCategoryPath);
    assert.equal(relativePath.startsWith('..'), false);
    assert.equal(res.statusCode, 404);
  } finally {
    fs.existsSync = originalExistsSync;
  }
});

test('category image lookup rejects excessive route parameters', async () => {
  const res = makeResponse();
  await getCategoryImages({ params: { category: 'x'.repeat(101) } }, res);
  assert.equal(res.statusCode, 400);
});
