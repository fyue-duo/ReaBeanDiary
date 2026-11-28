const test = require('node:test');
const assert = require('node:assert/strict');

const {
  getStreakDays,
  countInMonth,
  getMoodDistribution,
  getWeekStats
} = require('../utils/statistics');

function diaryAt(year, monthIndex, day, extra = {}) {
  return {
    createdAt: new Date(year, monthIndex, day, 12).getTime(),
    ...extra
  };
}

// 2026-11-28 18:00
const NOW = new Date(2026, 10, 28, 18);

test('getStreakDays counts consecutive days including today', () => {
  const diaries = [
    diaryAt(2026, 10, 28),
    diaryAt(2026, 10, 27),
    diaryAt(2026, 10, 26)
  ];

  assert.equal(getStreakDays(diaries, NOW), 3);
});

test('getStreakDays starts from yesterday when today is empty', () => {
  const diaries = [
    diaryAt(2026, 10, 27),
    diaryAt(2026, 10, 26)
  ];

  assert.equal(getStreakDays(diaries, NOW), 2);
});

test('getStreakDays stops at gap', () => {
  const diaries = [
    diaryAt(2026, 10, 28),
    diaryAt(2026, 10, 26)
  ];

  assert.equal(getStreakDays(diaries, NOW), 1);
});

test('getStreakDays returns 0 when today and yesterday are empty', () => {
  assert.equal(getStreakDays([diaryAt(2026, 10, 25)], NOW), 0);
  assert.equal(getStreakDays([], NOW), 0);
});

test('countInMonth', () => {
  const diaries = [
    diaryAt(2026, 10, 1),
    diaryAt(2026, 10, 28),
    diaryAt(2026, 9, 31)
  ];

  assert.equal(countInMonth(diaries, 2026, 11), 2);
  assert.equal(countInMonth(diaries, 2026, 10), 1);
});

test('getMoodDistribution', () => {
  const diaries = [
    { mood: '开心' },
    { mood: '开心' },
    { mood: '' },
    {}
  ];

  const dist = getMoodDistribution(diaries);
  const happy = dist.find(item => item.mood === '开心');
  const unset = dist.find(item => item.mood === '未设置');

  assert.equal(happy.count, 2);
  assert.equal(happy.percent, 50);
  assert.equal(unset.count, 2);
  assert.equal(unset.percent, 50);
});

test('getWeekStats returns 7 days ending today', () => {
  const diaries = [
    diaryAt(2026, 10, 28),
    diaryAt(2026, 10, 28),
    diaryAt(2026, 10, 26)
  ];

  const stats = getWeekStats(diaries, NOW);

  assert.equal(stats.length, 7);
  assert.equal(stats[6].label, '11/28');
  assert.equal(stats[6].count, 2);
  assert.equal(stats[4].label, '11/26');
  assert.equal(stats[4].count, 1);
});
