const StorageService = require('./StorageService');
const { createId } = require('../utils/id');
const { validateDiary } = require('../utils/validation');
const { DEFAULT_SETTINGS } = require('../constants/config');

let diaryCache = null;
let indexCache = null;
let migrationChecked = false;

function createEmptyIndex() {
  return {
    version: 2,
    ids: [],
    drafts: [],
    tags: [],
    settings: { ...DEFAULT_SETTINGS }
  };
}

function invalidateCache() {
  diaryCache = null;
  indexCache = null;
}

// 把旧版单 key 数据迁移成「索引 + 每篇日记一个 key」
function ensureMigrated() {
  if (migrationChecked) return;

  if (StorageService.getMigrationFlag()) {
    migrationChecked = true;
    return;
  }

  const existingIndex = StorageService.getIndex();

  if (existingIndex && Array.isArray(existingIndex.ids)) {
    // 上次迁移可能写到一半，用旧数据补齐缺失的日记和索引
    const legacy = StorageService.getLegacyDatabase();

    if (legacy && Array.isArray(legacy.diaries)) {
      const ids = new Set(existingIndex.ids);
      let changed = false;

      legacy.diaries.forEach(diary => {
        if (!diary || typeof diary.id !== 'string' || !diary.id) return;

        if (!StorageService.getItem(diary.id)) {
          StorageService.saveItem(diary.id, diary);
        }

        if (!ids.has(diary.id)) {
          ids.add(diary.id);
          changed = true;
        }
      });

      if (changed) {
        existingIndex.ids = Array.from(ids);
        StorageService.saveIndex(existingIndex);
      }
    }

    StorageService.setMigrationFlag();
    StorageService.removeLegacyDatabase();
    migrationChecked = true;
    invalidateCache();
    return;
  }

  const legacy = StorageService.getLegacyDatabase();
  const legacyDiaries = legacy && Array.isArray(legacy.diaries)
    ? legacy.diaries
    : [];

  const ids = [];

  legacyDiaries.forEach(diary => {
    if (!diary || typeof diary.id !== 'string' || !diary.id) return;

    if (StorageService.saveItem(diary.id, diary)) {
      ids.push(diary.id);
    }
  });

  const index = {
    version: 2,
    ids,
    drafts: legacy && Array.isArray(legacy.drafts) ? legacy.drafts : [],
    tags: legacy && Array.isArray(legacy.tags) ? legacy.tags : [],
    settings: (legacy && legacy.settings) || { ...DEFAULT_SETTINGS }
  };

  if (!StorageService.saveIndex(index)) {
    // 索引写失败时保留旧数据，下次启动重试
    return;
  }

  StorageService.setMigrationFlag();
  StorageService.removeLegacyDatabase();
  migrationChecked = true;
  invalidateCache();
}

function readIndex() {
  ensureMigrated();

  if (indexCache) return indexCache;

  const stored = StorageService.getIndex();

  if (stored && Array.isArray(stored.ids)) {
    indexCache = {
      version: 2,
      ids: stored.ids,
      drafts: Array.isArray(stored.drafts) ? stored.drafts : [],
      tags: Array.isArray(stored.tags) ? stored.tags : [],
      settings: stored.settings || { ...DEFAULT_SETTINGS }
    };
  } else {
    indexCache = createEmptyIndex();
  }

  return indexCache;
}

function writeIndex(index) {
  if (!StorageService.saveIndex(index)) {
    invalidateCache();
    return false;
  }

  indexCache = index;
  return true;
}

const DiaryService = {

  ensureMigrated,

  // 获取所有日记
  getAll() {
    if (diaryCache) return diaryCache.slice();

    const index = readIndex();
    const diaries = [];

    index.ids.forEach(id => {
      const diary = StorageService.getItem(id);

      if (diary && diary.id) {
        diaries.push(diary);
      }
    });

    diaries.sort((a, b) => {
      if (a.isPinned !== b.isPinned) {
        return Number(b.isPinned) - Number(a.isPinned);
      }

      return b.createdAt - a.createdAt;
    });

    diaryCache = diaries;
    return diaries.slice();
  },

  // 根据 ID 获取日记
  getById(id) {
    if (!id) return null;

    ensureMigrated();

    return StorageService.getItem(id);
  },

  // 新建日记
  create(data) {
    ensureMigrated();

    const now = Date.now();

    // 优先使用日历传入的日期，没有传入则使用当前时间
    const createdAt = data && Number.isFinite(data.createdAt)
      ? data.createdAt
      : now;

    const diary = {
      title: '',
      content: '',
      mood: '',
      weather: '',
      tags: [],
      images: [],
      location: '',
      isPrivate: true,
      isPinned: false,
      ...data,

      // 保证每篇新日记都有独立 ID
      id: createId(),

      // 使用用户选择的日期
      createdAt: createdAt,

      // 更新时间仍然使用当前时间
      updatedAt: now
    };

    const validation = validateDiary(diary);

    if (!validation.valid) {
      return {
        success: false,
        message: validation.message
      };
    }

    if (!StorageService.saveItem(diary.id, diary)) {
      return {
        success: false,
        message: '保存失败，请检查本地存储空间'
      };
    }

    const index = readIndex();

    index.ids.push(diary.id);

    if (!writeIndex(index)) {
      StorageService.removeItem(diary.id);

      return {
        success: false,
        message: '保存失败，请检查本地存储空间'
      };
    }

    invalidateCache();

    return {
      success: true,
      data: diary
    };
  },

  // 编辑日记
  update(id, data) {
    ensureMigrated();

    const current = StorageService.getItem(id);

    if (!current) {
      return {
        success: false,
        message: '日记不存在'
      };
    }

    const diary = {
      ...current,
      ...data,
      id,
      // 编辑时保留原来的创建日期
      createdAt: current.createdAt,
      updatedAt: Date.now()
    };

    const validation = validateDiary(diary);

    if (!validation.valid) {
      return {
        success: false,
        message: validation.message
      };
    }

    if (!StorageService.saveItem(id, diary)) {
      return {
        success: false,
        message: '更新失败'
      };
    }

    invalidateCache();

    return {
      success: true,
      data: diary
    };
  },

  // 删除日记
  delete(id) {
    ensureMigrated();

    const target = StorageService.getItem(id);

    if (!target) {
      return {
        success: false,
        message: '日记不存在'
      };
    }

    const index = readIndex();
    const nextIds = index.ids.filter(item => item !== id);

    if (nextIds.length !== index.ids.length) {
      index.ids = nextIds;

      if (!writeIndex(index)) {
        return {
          success: false,
          message: '删除失败'
        };
      }
    }

    StorageService.removeItem(id);
    invalidateCache();

    return {
      success: true,
      data: target
    };
  },

  // 保存草稿
  saveDraft(data) {
    ensureMigrated();

    const index = readIndex();

    index.drafts = [{
      ...data,
      savedAt: Date.now()
    }];

    return writeIndex(index);
  },

  // 获取草稿
  getDraft() {
    ensureMigrated();

    const index = readIndex();

    return index.drafts && index.drafts.length
      ? index.drafts[0]
      : null;
  },

  // 删除草稿
  clearDraft() {
    ensureMigrated();

    const index = readIndex();

    index.drafts = [];

    return writeIndex(index);
  },

  // 添加标签
  addTag(tag) {
    ensureMigrated();

    const value = String(tag || '').trim();

    if (!value) return false;

    const index = readIndex();

    if (!index.tags.includes(value)) {
      index.tags.push(value);
    }

    return writeIndex(index);
  },

  // 获取标签
  getTags() {
    ensureMigrated();

    return readIndex().tags || [];
  },

  // 设置
  getSettings() {
    ensureMigrated();

    return readIndex().settings;
  },

  saveSettings(settings) {
    ensureMigrated();

    const index = readIndex();

    index.settings = {
      ...index.settings,
      ...settings
    };

    return writeIndex(index);
  },

  // 导出快照（备份用）
  getSnapshot() {
    ensureMigrated();

    const index = readIndex();

    return {
      version: 2,
      diaries: this.getAll(),
      drafts: index.drafts.slice(),
      tags: index.tags.slice(),
      settings: { ...index.settings }
    };
  },

  // 导入日记（按 ID 去重，返回新增/失败数量）
  importDiaries(diaries) {
    ensureMigrated();

    const index = readIndex();
    const existing = new Set(index.ids);

    let added = 0;
    let failed = 0;

    diaries.forEach(diary => {
      if (
        !diary ||
        typeof diary.id !== 'string' ||
        !diary.id
      ) {
        return;
      }

      if (existing.has(diary.id)) return;

      if (!StorageService.saveItem(diary.id, diary)) {
        failed++;
        return;
      }

      index.ids.push(diary.id);
      existing.add(diary.id);
      added++;
    });

    if (added > 0 && !writeIndex(index)) {
      failed += added;
      added = 0;
    }

    if (added > 0) {
      invalidateCache();
    }

    return { added, failed };
  },

  // 合并标签
  mergeTags(tags) {
    ensureMigrated();

    const index = readIndex();
    const tagSet = new Set(index.tags);

    (tags || []).forEach(tag => {
      if (tagSet.size >= 100) return;

      if (typeof tag === 'string') {
        const value = tag.trim().slice(0, 20);
        if (value) tagSet.add(value);
      }
    });

    index.tags = Array.from(tagSet);

    return writeIndex(index);
  },

  // 清空所有日记
  clearAll() {
    ensureMigrated();

    const index = readIndex();

    index.ids.forEach(id => StorageService.removeItem(id));

    index.ids = [];
    index.drafts = [];

    const saved = writeIndex(index);
    invalidateCache();

    return saved;
  }
};

module.exports = DiaryService;
