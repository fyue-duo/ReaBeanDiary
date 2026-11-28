const test = require('node:test');
const assert = require('node:assert/strict');

const {
  sanitizeDiary,
  validateBackupPayload,
  MAX_BACKUP_DIARIES
} = require('../utils/backup');

test('sanitizeDiary keeps known fields and strips unknown ones', () => {
  const diary = sanitizeDiary({
    id: ' d1 ',
    title: 't',
    content: 'c',
    mood: '开心',
    weather: '晴天',
    tags: ['a', '', 1],
    images: ['p', 2],
    location: 'x',
    isPrivate: false,
    isPinned: true,
    createdAt: 1000,
    updatedAt: 2000,
    evil: 'drop me'
  });

  assert.equal(diary.id, 'd1');
  assert.deepEqual(diary.tags, ['a']);
  assert.deepEqual(diary.images, ['p']);
  assert.equal(diary.isPrivate, false);
  assert.equal(diary.isPinned, true);
  assert.equal(diary.updatedAt, 2000);
  assert.equal(diary.evil, undefined);
});

test('sanitizeDiary rejects invalid id / createdAt', () => {
  assert.equal(sanitizeDiary(null), null);
  assert.equal(sanitizeDiary({ id: '', createdAt: 1 }), null);
  assert.equal(sanitizeDiary({ id: 'x', createdAt: '1' }), null);
  assert.equal(sanitizeDiary({ id: 'x', createdAt: 0 }), null);
});

test('sanitizeDiary caps lengths', () => {
  const diary = sanitizeDiary({
    id: 'x',
    title: 'a'.repeat(200),
    content: 'b'.repeat(30000),
    tags: new Array(60).fill('t'),
    createdAt: 1
  });

  assert.equal(diary.title.length, 100);
  assert.equal(diary.content.length, 20000);
  assert.equal(diary.tags.length, 50);
});

test('validateBackupPayload', () => {
  assert.equal(validateBackupPayload(null), false);
  assert.equal(validateBackupPayload({ app: 'x' }), false);

  assert.equal(validateBackupPayload({
    app: '红豆日记',
    backupVersion: 1,
    database: { diaries: [], tags: [] }
  }), true);

  assert.equal(validateBackupPayload({
    app: '红豆日记',
    backupVersion: 1,
    database: { diaries: [], tags: {} }
  }), false);
});

test('MAX_BACKUP_DIARIES is a positive number', () => {
  assert.ok(MAX_BACKUP_DIARIES > 0);
});
