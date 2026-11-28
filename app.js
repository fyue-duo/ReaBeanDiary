const DiaryService = require('./services/DiaryService');

App({
  globalData: {
    theme: 'light',
    systemInfo: null
  },

  onLaunch() {
    // 初始化微信云开发
    if (!wx.cloud) {
      console.error('当前微信基础库不支持云开发');
    } else {
      wx.cloud.init({
        env: 'cloud1-d9ga5k3us3e99835f',
        traceUser: true
      });
    }

    this.initSystemInfo();
    this.initDatabase();
    this.initTheme();
  },

  initSystemInfo() {
    try {
      this.globalData.systemInfo = wx.getSystemInfoSync();
    } catch (error) {
      console.error('获取系统信息失败', error);
    }
  },

  initDatabase() {
    try {
      // 首次启动或旧版数据升级：迁移到「索引 + 每篇日记一个 key」
      DiaryService.ensureMigrated();
    } catch (error) {
      console.error('数据库初始化失败', error);
    }
  },

  initTheme() {
    const settings = DiaryService.getSettings();

    this.globalData.theme =
      settings && settings.theme ? settings.theme : 'light';
  }
});
