const test = require('node:test');
const assert = require('node:assert/strict');

const LEGACY_KEY = 'DIARY_DATABASE';
const INDEX_KEY = 'DIARY_INDEX_V2';

// 用内存 Map 模拟 wx 本地存储
function setupStorage(initial = {}) {
  const store = new Map(Object.entries(initial));

  global.wx = {
    getStorageSync(key) {
      return store.has(key) ? store.get(key) : '';
    },
    setStorageSync(key, value) {
      store.set(key, value);
    },
    removeStorageSync(key) {
      store.delete(key);
    },
    clearStorageSync() {
      store.clear();
    }
  };

  return store;
}

function freshService() {
  delete require.cache[require.resolve('../services/DiaryService')];
  delete require.cache[require.resolve('../services/StorageService')];
  return require('../services/DiaryService');
}

test('migrates legacy single-key database to v2', () => {
  const store = setupStorage({
    [LEGACY_KEY]: {
      version: 1,
      diaries: [
        {
          id: 'd1',
          title: '旧日记',
          content: '内容',
          createdAt: 1000,
          updatedAt: 1000
        }
      ],
      drafts: [],
      tags: ['旧标签'],
      settings: { theme: 'light' }
    }
  });

  const DiaryService = freshService();
  DiaryService.ensureMigrated();

  assert.equal(DiaryService.getAll().length, 1);
  assert.equal(DiaryService.getById('d1').title, '旧日记');
  assert.deepEqual(DiaryService.getTags(), ['旧标签']);
  assert.equal(store.has(LEGACY_KEY), false);
  assert.ok(store.has('DIARY_ITEM_d1'));
  assert.ok(store.has(INDEX_KEY));
});

test('migration is idempotent across reloads', () => {
  setupStorage({
    [LEGACY_KEY]: {
      diaries: [{ id: 'd1', createdAt: 1 }],
      tags: [],
      drafts: []
    }
  });

  const first = freshService();
  first.ensureMigrated();
  assert.equal(first.getAll().length, 1);

  const second = freshService();
  second.ensureMigrated();
  assert.equal(second.getAll().length, 1);
});

test('create / get / update / delete', () => {
  setupStorage();
  const DiaryService = freshService();

  const created = DiaryService.create({
    title: '第一篇',
    content: '你好',
    createdAt: 1000
  });

  assert.equal(created.success, true);
  assert.equal(created.data.createdAt, 1000);
  assert.equal(DiaryService.getAll().length, 1);

  const id = created.data.id;
  assert.equal(DiaryService.getById(id).title, '第一篇');

  const updated = DiaryService.update(id, { title: '改过的' });

  assert.equal(updated.success, true);
  assert.equal(updated.data.title, '改过的');
  assert.equal(updated.data.createdAt, 1000);

  const deleted = DiaryService.delete(id);

  assert.equal(deleted.success, true);
  assert.equal(DiaryService.getAll().length, 0);
  assert.equal(DiaryService.getById(id), null);
});

test('pinned diaries come first, then newest', () => {
  setupStorage();
  const DiaryService = freshService();

  DiaryService.create({ title: 'old', createdAt: 1000 });
  DiaryService.create({ title: 'new', createdAt: 3000 });
  DiaryService.create({ title: 'pin', createdAt: 2000, isPinned: true });

  const titles = DiaryService.getAll().map(item => item.title);

  assert.deepEqual(titles, ['pin', 'new', 'old']);
});

test('create rejects empty diary', () => {
  setupStorage();
  const DiaryService = freshService();

  const result = DiaryService.create({ title: '', content: '' });

  assert.equal(result.success, false);
  assert.equal(DiaryService.getAll().length, 0);
});

test('drafts, tags and settings', () => {
  setupStorage();
  const DiaryService = freshService();

  DiaryService.saveDraft({ title: 'draft', diaryDate: '2026-11-28' });
  assert.equal(DiaryService.getDraft().title, 'draft');

  DiaryService.clearDraft();
  assert.equal(DiaryService.getDraft(), null);

  DiaryService.addTag('生活');
  DiaryService.addTag('生活');
  DiaryService.addTag('旅行');
  assert.deepEqual(DiaryService.getTags(), ['生活', '旅行']);

  DiaryService.saveSettings({ theme: 'dark' });
  assert.equal(DiaryService.getSettings().theme, 'dark');
});

test('importDiaries dedupes by id', () => {
  setupStorage();
  const DiaryService = freshService();

  DiaryService.create({ title: 'local', createdAt: 1 });

  const localId = DiaryService.getAll()[0].id;

  const result = DiaryService.importDiaries([
    { id: localId, title: 'dup', createdAt: 1 },
    { id: 'remote-1', title: 'remote', createdAt: 2 },
    { id: 'remote-1', title: 'remote dup', createdAt: 2 }
  ]);

  assert.equal(result.added, 1);
  assert.equal(result.failed, 0);
  assert.equal(DiaryService.getAll().length, 2);
});

test('getSnapshot includes diaries, tags, drafts, settings', () => {
  setupStorage();
  const DiaryService = freshService();

  DiaryService.create({ title: 'a', content: 'b' });
  DiaryService.addTag('t');
  DiaryService.saveDraft({ title: 'draft' });

  const snap = DiaryService.getSnapshot();

  assert.equal(snap.diaries.length, 1);
  assert.deepEqual(snap.tags, ['t']);
  assert.equal(snap.drafts.length, 1);
  assert.ok(snap.settings);
});
