function padZero(num) {
  return num < 10 ? '0' + num : String(num);
}

// 统一日期 key：YYYY-MM-DD
function getDateKey(date) {
  return date.getFullYear() + '-' +
    padZero(date.getMonth() + 1) + '-' +
    padZero(date.getDate());
}

// 生成固定 42 格（6 行 × 7 列）的月历数据，周一开头
// month 是 1-based（1 月 = 1）
function buildCalendarDays(year, month, todayKey, selectedDate) {
  const firstDay = new Date(year, month - 1, 1);

  // JS 里周日 = 0；这里转换成周一 = 0，周日 = 6
  const firstWeekDay = (firstDay.getDay() + 6) % 7;
  const days = [];

  for (let i = 0; i < 42; i++) {
    const dayNumber = i - firstWeekDay + 1;
    const date = new Date(year, month - 1, dayNumber);
    const dateKey = getDateKey(date);

    days.push({
      dateKey,
      day: date.getDate(),
      isCurrentMonth: date.getMonth() === month - 1,
      isToday: dateKey === todayKey,
      isSelected: dateKey === selectedDate
    });
  }

  return days;
}

module.exports = {
  padZero,
  getDateKey,
  buildCalendarDays
};
