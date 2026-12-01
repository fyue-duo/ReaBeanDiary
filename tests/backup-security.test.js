const test = require('node:test');
const assert = require('node:assert/strict');

const { sanitizeDiary } = require('../utils/backup');

const ROOT = '/user/data';

test('sanitizeDiary rejects path traversal and non-image paths', () => {
  const diary = sanitizeDiary({
    id: 'd1',
    title: 't',
    content: 'c',
    createdAt: 1000,
    images: [
      `${ROOT}/a.jpg`,
      `${ROOT}/../b.jpg`,
      'https://evil.example/c.jpg',
      `${ROOT}/d.txt`,
      `${ROOT}/e.png`
    ]
  }, ROOT);

  assert.deepEqual(diary.images, [
    `${ROOT}/a.jpg`,
    `${ROOT}/e.png`
  ]);
});

test('sanitizeDiary caps images, tags and id', () => {
  const diary = sanitizeDiary({
    id: 'd1',
    title: 't',
    content: 'c',
    createdAt: 1000,
    images: new Array(12).fill(`${ROOT}/a.jpg`),
    tags: new Array(60).fill('x'.repeat(50))
  }, ROOT);

  assert.equal(diary.images.length, 9);
  assert.equal(diary.tags.length, 50);
  assert.equal(diary.tags[0].length, 20);

  assert.equal(sanitizeDiary({
    id: '../evil',
    createdAt: 1000
  }, ROOT), null);

  assert.equal(sanitizeDiary({
    id: 'a'.repeat(65),
    createdAt: 1000
  }, ROOT), null);
});