const test = require('node:test');
const assert = require('node:assert/strict');
const cloudinary = require('cloudinary').v2;
const uploadController = require('../controllers/uploadController');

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

test('upload-by-link rejects malformed and unsafe URL schemes before provider calls', async () => {
  const originalUpload = cloudinary.uploader.upload;
  let calls = 0;
  cloudinary.uploader.upload = async () => {
    calls += 1;
    return { secure_url: 'https://cdn.example/image.jpg' };
  };
  try {
    for (const link of [
      '',
      'not-a-url',
      'file:///etc/passwd',
      'javascript:alert(1)',
      'https://user:pass@example.com/image.jpg',
      `https://example.com/${'x'.repeat(2048)}`,
    ]) {
      const res = makeResponse();
      await uploadController.uploadByLink({ body: { link } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(calls, 0);
  } finally {
    cloudinary.uploader.upload = originalUpload;
  }
});

test('upload-by-link accepts HTTP URLs and preserves the URL response contract', async () => {
  const originalUpload = cloudinary.uploader.upload;
  let uploadedUrl;
  cloudinary.uploader.upload = async (url) => {
    uploadedUrl = url;
    return { secure_url: 'https://cdn.example/image.jpg' };
  };
  try {
    const res = makeResponse();
    await uploadController.uploadByLink({
      body: { link: ' https://images.example.com/photo.jpg ' },
    }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(uploadedUrl, 'https://images.example.com/photo.jpg');
    assert.equal(res.body, 'https://cdn.example/image.jpg');
  } finally {
    cloudinary.uploader.upload = originalUpload;
  }
});

test('upload provider failures do not expose provider error details', async () => {
  const originalUpload = cloudinary.uploader.upload;
  cloudinary.uploader.upload = async () => {
    throw new Error('provider account secret');
  };
  try {
    const linkResponse = makeResponse();
    await uploadController.uploadByLink({
      body: { link: 'https://images.example.com/photo.jpg' },
    }, linkResponse);
    assert.equal(linkResponse.statusCode, 500);
    assert.deepEqual(linkResponse.body, { message: 'Error uploading from link' });

    const fileResponse = makeResponse();
    await uploadController.uploadPhoto({ files: [{ path: 'image.jpg' }] }, fileResponse);
    assert.equal(fileResponse.statusCode, 500);
    assert.deepEqual(fileResponse.body, { message: 'Error uploading files' });
  } finally {
    cloudinary.uploader.upload = originalUpload;
  }
});
