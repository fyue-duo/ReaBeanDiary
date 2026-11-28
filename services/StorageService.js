const {
  STORAGE_KEYS,
  DIARY_ITEM_PREFIX
} = require('../constants/config');

const StorageService = {

  // 读取数据
  get(key, defaultValue = null) {
    try {
      const result = wx.getStorageSync(key);

      return result === '' || result === undefined
        ? defaultValue
        : result;

    } catch (error) {
      console.error('Storage读取失败:', error);
      return defaultValue;
    }
  },

  // 保存数据
  set(key, value) {
    try {
      wx.setStorageSync(key, value);
      return true;

    } catch (error) {
      console.error('Storage保存失败:', error);
      return false;
    }
  },

  // 删除指定数据
  remove(key) {
    try {
      wx.removeStorageSync(key);
      return true;

    } catch (error) {
      console.error('Storage删除失败:', error);
      return false;
    }
  },

  // 清空所有本地数据
  clear() {
    try {
      wx.clearStorageSync();
      return true;

    } catch (error) {
      console.error('Storage清空失败:', error);
      return false;
    }
  },

  // 获取存储空间信息
  getInfo() {
    try {
      return wx.getStorageInfoSync();

    } catch (error) {
      console.error('获取存储信息失败:', error);
      return null;
    }
  },

  // ------- v2 索引 -------

  getIndex() {
    return this.get(STORAGE_KEYS.INDEX, null);
  },

  saveIndex(index) {
    return this.set(STORAGE_KEYS.INDEX, index);
  },

  getMigrationFlag() {
    return this.get(STORAGE_KEYS.MIGRATED, false) === true;
  },

  setMigrationFlag() {
    return this.set(STORAGE_KEYS.MIGRATED, true);
  },

  getLegacyDatabase() {
    return this.get(STORAGE_KEYS.DATABASE, null);
  },

  removeLegacyDatabase() {
    return this.remove(STORAGE_KEYS.DATABASE);
  },

  // ------- 单篇日记 -------

  itemKey(id) {
    return DIARY_ITEM_PREFIX + id;
  },

  getItem(id) {
    return this.get(this.itemKey(id), null);
  },

  saveItem(id, diary) {
    return this.set(this.itemKey(id), diary);
  },

  removeItem(id) {
    return this.remove(this.itemKey(id));
  }
};

module.exports = StorageService;
