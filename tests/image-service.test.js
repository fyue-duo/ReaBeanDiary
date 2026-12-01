const test = require('node:test');
const assert = require('node:assert/strict');

const ROOT = '/user/data';
const unlinked = [];

global.wx = {
  env: { USER_DATA_PATH: ROOT },
  getFileSystemManager() {
    return {
      unlink({ filePath, success }) {
        unlinked.push(filePath);
        if (success) success();
      }
    };
  }
};

const ImageService = require('../services/ImageService');

test('deleteImage rejects traversal and network paths', async () => {
  unlinked.length = 0;

  assert.equal(
    await ImageService.deleteImage(`${ROOT}/../secret.jpg`),
    false
  );
  assert.equal(
    await ImageService.deleteImage('https://evil.example/a.jpg'),
    false
  );
  assert.deepEqual(unlinked, []);
});

test('deleteImage deletes a safe local image', async () => {
  unlinked.length = 0;

  assert.equal(
    await ImageService.deleteImage(`${ROOT}/a.jpg`),
    true
  );
  assert.deepEqual(unlinked, [`${ROOT}/a.jpg`]);
});