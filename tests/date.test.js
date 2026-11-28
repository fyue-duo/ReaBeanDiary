const test = require('node:test');
const assert = require('node:assert/strict');

const {
  padZero,
  formatDate,
  formatTime,
  formatDateTime,
  getDayStart,
  getDayEnd,
  isSameDay,
  getFirstDayWeek,
  getMonthDays,
  getWeekDay
} = require('../utils/date');

test('padZero', () => {
  assert.equal(padZero(3), '03');
  assert.equal(padZero(12), '12');
});

test('formatDate / formatTime / formatDateTime', () => {
  const t = new Date(2026, 10, 28, 9, 5, 0).getTime();

  assert.equal(formatDate(t), '2026-11-28');
  assert.equal(formatTime(t), '09:05');
  assert.equal(formatDateTime(t), '2026-11-28 09:05');
});

test('getMonthDays handles leap year', () => {
  assert.equal(getMonthDays(2024, 2), 29);
  assert.equal(getMonthDays(2023, 2), 28);
  assert.equal(getMonthDays(2026, 4), 30);
});

test('getFirstDayWeek', () => {
  // 2024-02-01 是周四
  assert.equal(getFirstDayWeek(2024, 2), 4);
});

test('isSameDay', () => {
  const a = new Date(2026, 10, 28, 1).getTime();
  const b = new Date(2026, 10, 28, 23).getTime();
  const c = new Date(2026, 10, 29, 1).getTime();

  assert.equal(isSameDay(a, b), true);
  assert.equal(isSameDay(a, c), false);
});

test('getDayStart / getDayEnd', () => {
  const t = new Date(2026, 10, 28, 15, 30).getTime();

  assert.equal(formatTime(getDayStart(t)), '00:00');
  assert.equal(formatTime(getDayEnd(t)), '23:59');
});

test('getWeekDay', () => {
  // 2026-11-28 是星期六
  assert.equal(getWeekDay(new Date(2026, 10, 28).getTime()), '星期六');
});
