const { formatDate } = require('./date');

// 连续记录天数
// 今天有记录从今天算；今天没有但昨天有，从昨天算；都没有则为 0
function getStreakDays(diaries, now = new Date()) {
  const dateSet = new Set(
    diaries
      .filter(item => item && item.createdAt)
      .map(item => formatDate(item.createdAt))
  );

  if (!dateSet.size) return 0;

  const cursor = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const todayKey = formatDate(cursor.getTime());

  if (!dateSet.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);

    if (!dateSet.has(formatDate(cursor.getTime()))) {
      return 0;
    }
  }

  let streak = 0;

  while (dateSet.has(formatDate(cursor.getTime()))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

// 指定月份（month 为 1-based）的日记数量
function countInMonth(diaries, year, month) {
  return diaries.filter(item => {
    if (!item || !item.createdAt) return false;

    const date = new Date(item.createdAt);

    return date.getFullYear() === year &&
      date.getMonth() + 1 === month;
  }).length;
}

// 心情分布
function getMoodDistribution(diaries) {
  const counts = {};

  diaries.forEach(item => {
    const mood = (item && item.mood) || '未设置';
    counts[mood] = (counts[mood] || 0) + 1;
  });

  const total = diaries.length || 1;

  return Object.keys(counts).map(mood => ({
    mood,
    count: counts[mood],
    percent: Math.round(counts[mood] / total * 100)
  }));
}

// 最近 7 天每天的记录数量（从 6 天前到今天）
function getWeekStats(diaries, now = new Date()) {
  const countByDate = new Map();

  diaries.forEach(item => {
    if (!item || !item.createdAt) return;

    const key = formatDate(item.createdAt);
    countByDate.set(key, (countByDate.get(key) || 0) + 1);
  });

  const stats = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - i
    );

    const key = formatDate(date.getTime());

    stats.push({
      label: `${date.getMonth() + 1}/${date.getDate()}`,
      count: countByDate.get(key) || 0
    });
  }

  return stats;
}

module.exports = {
  getStreakDays,
  countInMonth,
  getMoodDistribution,
  getWeekStats
};
