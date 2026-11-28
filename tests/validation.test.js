const test = require('node:test');
const assert = require('node:assert/strict');

const { validateDiary } = require('../utils/validation');

test('rejects null diary', () => {
  assert.equal(validateDiary(null).valid, false);
});

test('requires title or content', () => {
  assert.equal(validateDiary({ title: '', content: '' }).valid, false);
  assert.equal(validateDiary({ title: '', content: '正文' }).valid, true);
  assert.equal(validateDiary({ title: '标题', content: '' }).valid, true);
});

test('title max 100', () => {
  assert.equal(
    validateDiary({ title: 'a'.repeat(100), content: '' }).valid,
    true
  );
  assert.equal(
    validateDiary({ title: 'a'.repeat(101), content: '' }).valid,
    false
  );
});

test('content max 20000', () => {
  assert.equal(
    validateDiary({ title: 't', content: 'a'.repeat(20000) }).valid,
    true
  );
  assert.equal(
    validateDiary({ title: 't', content: 'a'.repeat(20001) }).valid,
    false
  );
});

test('images max 9', () => {
  assert.equal(
    validateDiary({ title: 't', images: new Array(9).fill('x') }).valid,
    true
  );
  assert.equal(
    validateDiary({ title: 't', images: new Array(10).fill('x') }).valid,
    false
  );
});
