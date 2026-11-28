const test = require('node:test');
const assert = require('node:assert/strict');

const {
  padZero,
  getDateKey,
  buildCalendarDays
} = require('../utils/calendar');

test('padZero / getDateKey', () => {
  assert.equal(padZero(5), '05');
  assert.equal(getDateKey(new Date(2026, 0, 5)), '2026-01-05');
});

test('buildCalendarDays returns 42 Monday-first cells', () => {
  const days = buildCalendarDays(2024, 2, '2024-02-10', '2024-02-01');

  assert.equal(days.length, 42);
  assert.equal(days[0].dateKey, '2024-01-29');
  assert.equal(days[0].isCurrentMonth, false);
  assert.equal(days[3].dateKey, '2024-02-01');
  assert.equal(days[3].isCurrentMonth, true);
  assert.equal(days[3].isSelected, true);

  const currentMonth = days.filter(day => day.isCurrentMonth);
  assert.equal(currentMonth.length, 29);

  const today = days.find(day => day.isToday);
  assert.equal(today.dateKey, '2024-02-10');
});

test('buildCalendarDays handles month starting on Sunday', () => {
  // 2024-09-01 是周日，周一开头时应在第 7 格
  const days = buildCalendarDays(2024, 9, '', '');

  assert.equal(days[0].dateKey, '2024-08-26');
  assert.equal(days[6].dateKey, '2024-09-01');
});
