const DiaryService = require('../../services/DiaryService');
const {
  getStreakDays,
  countInMonth,
  getMoodDistribution,
  getWeekStats
} = require('../../utils/statistics');

Page({
  data: {
    totalCount: 0,
    monthCount: 0,
    continuousDays: 0,
    moodStats: [],
    weekStats: [],
    hasDiaries: false
  },

  onShow() {
    this.loadStats();
  },

  loadStats() {
    const diaries = DiaryService.getAll() || [];

    const validDiaries = diaries.filter(item => item && item.createdAt);

    const now = new Date();

    const weekStats = getWeekStats(validDiaries, now).map(item => ({
      ...item,
      height: Math.max(item.count * 25, item.count > 0 ? 12 : 4)
    }));

    this.setData({
      totalCount: validDiaries.length,
      monthCount: countInMonth(
        validDiaries,
        now.getFullYear(),
        now.getMonth() + 1
      ),
      continuousDays: getStreakDays(validDiaries, now),
      moodStats: getMoodDistribution(validDiaries),
      weekStats,
      hasDiaries: validDiaries.length > 0
    });
  }
});
