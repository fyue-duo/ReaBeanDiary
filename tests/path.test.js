const test = require('node:test');
const assert = require('node:assert/strict');

const {
  isSafeUserFile,
  isSafeUserImage
} = require('../utils/path');

const ROOT = '/user/data';

function setupWx() {
  global.wx = {
    env: { USER_DATA_PATH: ROOT }
  };
}

test('isSafeUserFile only allows files under USER_DATA_PATH', () => {
  setupWx();

  assert.equal(isSafeUserFile(`${ROOT}/a.json`, ['.json']), true);
  assert.equal(isSafeUserFile(`${ROOT}/../secret.json`, ['.json']), false);
  assert.equal(isSafeUserFile('/etc/passwd', ['.json']), false);
  assert.equal(isSafeUserFile(`${ROOT}/a.txt`, ['.json']), false);

  delete global.wx;
  assert.equal(isSafeUserFile(`${ROOT}/a.json`, ['.json']), false);
});

test('isSafeUserImage rejects traversal, network and non-image paths', () => {
  setupWx();

  assert.equal(isSafeUserImage(`${ROOT}/a.jpg`), true);
  assert.equal(isSafeUserImage(`${ROOT}/../a.jpg`), false);
  assert.equal(isSafeUserImage('https://evil.example/a.jpg'), false);
  assert.equal(isSafeUserImage(`${ROOT}/a.txt`), false);

  delete global.wx;
});