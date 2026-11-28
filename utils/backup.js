const MAX_BACKUP_FILE_SIZE = 10 * 1024 * 1024;
const MAX_BACKUP_DIARIES = 10000;

function isValidTimestamp(value) {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0;
}

// 只保留已知字段，避免坏备份污染本地数据
function sanitizeDiary(raw) {
  if (!raw || typeof raw !== 'object') return null;

  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;

  if (!isValidTimestamp(raw.createdAt)) return null;

  return {
    id: raw.id.trim(),
    title: typeof raw.title === 'string' ? raw.title.slice(0, 100) : '',
    content: typeof raw.content === 'string'
      ? raw.content.slice(0, 20000)
      : '',
    mood: typeof raw.mood === 'string' ? raw.mood : '',
    weather: typeof raw.weather === 'string' ? raw.weather : '',
    tags: Array.isArray(raw.tags)
      ? raw.tags
        .filter(tag => typeof tag === 'string' && tag.trim())
        .slice(0, 50)
      : [],
    images: Array.isArray(raw.images)
      ? raw.images.filter(path => typeof path === 'string')
      : [],
    location: typeof raw.location === 'string' ? raw.location : '',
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
  isValidTimestamp,
  sanitizeDiary,
  validateBackupPayload
};
