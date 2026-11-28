const STORAGE_KEYS = {
  // 旧版单 key 数据库，仅用于迁移
  DATABASE: 'DIARY_DATABASE',
  // v2：索引 + 每篇日记一个独立 key
  INDEX: 'DIARY_INDEX_V2',
  MIGRATED: 'DIARY_MIGRATION_V2',
  SETTINGS: 'DIARY_SETTINGS',
  THEME: 'DIARY_THEME',
  DRAFT: 'DIARY_DRAFT'
};

// 每篇日记的 key 前缀：DIARY_ITEM_<id>
const DIARY_ITEM_PREFIX = 'DIARY_ITEM_';

const DATABASE_VERSION = 2;

const DEFAULT_SETTINGS = {
  theme: 'light',
  reminderEnabled: false,
  reminderTime: '21:00',
  cloudSyncEnabled: false
};

const PAGE_SIZE = 10;

const MAX_IMAGES = 9;

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const THEME = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system'
};

module.exports = {
  STORAGE_KEYS,
  DIARY_ITEM_PREFIX,
  DATABASE_VERSION,
  DEFAULT_SETTINGS,
  PAGE_SIZE,
  MAX_IMAGES,
  MAX_IMAGE_SIZE,
  THEME
};