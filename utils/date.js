function padZero(num) {
  return String(num).padStart(2, '0');
}

// 格式化日期 YYYY-MM-DD
function formatDate(timestamp) {
  const date = new Date(timestamp);

  return [
    date.getFullYear(),
    padZero(date.getMonth() + 1),
    padZero(date.getDate())
  ].join('-');
}

// 格式化时间 HH:mm
function formatTime(timestamp) {
  const date = new Date(timestamp);

  return `${padZero(date.getHours())}:${padZero(date.getMinutes())}`;
}

// 格式化完整日期
function formatDateTime(timestamp) {
  return `${formatDate(timestamp)} ${formatTime(timestamp)}`;
}

// 获取当天开始时间
function getDayStart(timestamp = Date.now()) {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);

  return date.getTime();
}

// 获取当天结束时间
function getDayEnd(timestamp = Date.now()) {
  const date = new Date(timestamp);
  date.setHours(23, 59, 59, 999);

  return date.getTime();
}

// 判断是否同一天
function isSameDay(timestamp1, timestamp2) {
  return formatDate(timestamp1) === formatDate(timestamp2);
}

// 获取月份第一天是星期几
function getFirstDayWeek(year, month) {
  return new Date(year, month - 1, 1).getDay();
}

// 获取月份天数
function getMonthDays(year, month) {
  return new Date(year, month, 0).getDate();
}

// 获取星期文字
function getWeekDay(timestamp) {
  const weekdays = [
    '星期日',
    '星期一',
    '星期二',
    '星期三',
    '星期四',
    '星期五',
    '星期六'
  ];

  return weekdays[new Date(timestamp).getDay()];
}

module.exports = {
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
};