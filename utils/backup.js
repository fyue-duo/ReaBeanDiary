const { isSafeUserImage } = require('./path');

const MAX_BACKUP_FILE_SIZE = 10 * 1024 * 1024;
const MAX_BACKUP_DIARIES = 10000;
const MAX_IMAGES_PER_DIARY = 9;
const MAX_TAG_LENGTH = 20;
const MAX_TAGS = 50;
const MAX_ID_LENGTH = 64;

function isValidTimestamp(value) {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0;
}

// 只保留已知字段，避免坏备份污染本地数据
function sanitizeDiary(raw, userRoot = '') {
  if (!raw || typeof raw !== 'object') return null;

  if (typeof raw.id !== 'string') return null;

  const id = raw.id.trim();

  if (
    !id ||
    id.length > MAX_ID_LENGTH ||
    !/^[A-Za-z0-9_-]+$/.test(id)
  ) {
    return null;
  }

  if (!isValidTimestamp(raw.createdAt)) return null;

  return {
    id,
    title: typeof raw.title === 'string' ? raw.title.slice(0, 100) : '',
    content: typeof raw.content === 'string'
      ? raw.content.slice(0, 20000)
      : '',
    mood: typeof raw.mood === 'string'
      ? raw.mood.slice(0, 20)
      : '',
    weather: typeof raw.weather === 'string'
      ? raw.weather.slice(0, 20)
      : '',
    tags: Array.isArray(raw.tags)
      ? raw.tags
        .filter(tag => typeof tag === 'string' && tag.trim())
        .map(tag => tag.trim().slice(0, MAX_TAG_LENGTH))
        .slice(0, MAX_TAGS)
      : [],
    images: Array.isArray(raw.images)
      ? raw.images
        .filter(path => typeof path === 'string')
        // 运行时传入 USER_DATA_PATH，只允许本地图片目录下的路径
        .filter(path => !userRoot || isSafeUserImage(path, userRoot))
        .slice(0, MAX_IMAGES_PER_DIARY)
      : [],
    location: typeof raw.location === 'string'
      ? raw.location.slice(0, 40)
      : '',
    isPrivate: raw.isPrivate !== false,
    isPinned: !!raw.isPinned,
    createdAt: raw.createdAt,
    updatedAt: isValidTimestamp(raw.updatedAt)
      ? raw.updatedAt
      : raw.createdAt
  };
}

// 校验备份文件的外层结构
function validateBackupPayload(backup) {
  return !!(
    backup &&
    backup.app === '红豆日记' &&
    backup.backupVersion === 1 &&
    backup.database &&
    Array.isArray(backup.database.diaries) &&
    Array.isArray(backup.database.tags)
  );
}

module.exports = {
  MAX_BACKUP_FILE_SIZE,
  MAX_BACKUP_DIARIES,
  MAX_IMAGES_PER_DIARY,
  MAX_TAG_LENGTH,
  MAX_TAGS,
  isValidTimestamp,
  sanitizeDiary,
  validateBackupPayload
};
