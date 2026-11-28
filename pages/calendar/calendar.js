const DiaryService = require('../../services/DiaryService');
const {
  padZero,
  getDateKey,
  buildCalendarDays
} = require('../../utils/calendar');

function getMoodEmoji(mood) {
  if (!mood) return '';

  const value = String(mood);

  if (value.indexOf('开心') !== -1) return '😊';
  if (value.indexOf('快乐') !== -1) return '😄';
  if (value.indexOf('难过') !== -1) return '😢';
  if (value.indexOf('伤心') !== -1) return '🥺';
  if (value.indexOf('平静') !== -1) return '😌';
  if (value.indexOf('生气') !== -1) return '😠';
  if (value.indexOf('焦虑') !== -1) return '😟';
  if (value.indexOf('幸福') !== -1) return '🥰';
  if (value.indexOf('一般') !== -1) return '🙂';

  if (value.length <= 4) return value;

  return '🌸';
}

Page({
  data: {
    year: 0,
    month: 0,
    monthText: '',
    todayKey: '',
    selectedDate: '',
    selectedDateText: '',
    weekDays: ['一', '二', '三', '四', '五', '六', '日'],
    calendarDays: [],
    selectedDiaries: [],
    monthDiaryCount: 0,
    selectedDiaryCount: 0
  },

  onLoad() {
    const today = new Date();

    this.setData({
      year: today.getFullYear(),
      month: today.getMonth() + 1,
      todayKey: getDateKey(today),
      selectedDate: getDateKey(today)
    });
  },

  onShow() {
    this.updateCalendar();
  },

  updateCalendar() {
    const year = this.data.year;
    const month = this.data.month;
    const selectedDate = this.data.selectedDate;

    const diaries = DiaryService.getAll() || [];
    const diaryMap = {};

    diaries.forEach(diary => {
      if (!diary || !diary.createdAt) return;

      const date = new Date(diary.createdAt);

      if (isNaN(date.getTime())) return;

      const key = getDateKey(date);

      if (!diaryMap[key]) {
        diaryMap[key] = [];
      }

      diaryMap[key].push({
        ...diary,
        moodEmoji: getMoodEmoji(diary.mood),
        displayTitle: diary.title || '无标题日记'
      });
    });

    const calendarDays = buildCalendarDays(
      year,
      month,
      this.data.todayKey,
      selectedDate
    ).map(day => {
      const dayDiaries = diaryMap[day.dateKey] || [];

      return {
        ...day,
        hasDiary: dayDiaries.length > 0,
        diaryCount: dayDiaries.length,
        moodEmoji: dayDiaries.length
          ? getMoodEmoji(dayDiaries[0].mood)
          : ''
      };
    });

    const selectedDiaries = diaryMap[selectedDate] || [];
    const selectedParts = selectedDate.split('-');

    const selectedDateText =
      selectedParts[0] + '年' +
      Number(selectedParts[1]) + '月' +
      Number(selectedParts[2]) + '日';

    const monthDiaryCount = Object.keys(diaryMap)
      .filter(key => {
        return key.indexOf(
          year + '-' + padZero(month) + '-'
        ) === 0;
      })
      .reduce((total, key) => {
        return total + diaryMap[key].length;
      }, 0);

    this.setData({
      monthText: year + '年' + month + '月',
      calendarDays,
      selectedDateText,
      selectedDiaries,
      selectedDiaryCount: selectedDiaries.length,
      monthDiaryCount
    });
  },

  onSelectDate(e) {
    const dateKey = e.currentTarget.dataset.dateKey;

    if (!dateKey) return;

    const parts = dateKey.split('-');

    this.setData({
      selectedDate: dateKey,
      year: Number(parts[0]),
      month: Number(parts[1])
    }, () => {
      this.updateCalendar();
    });
  },

  prevMonth() {
    let year = this.data.year;
    let month = this.data.month - 1;

    if (month < 1) {
      month = 12;
      year--;
    }

    this.setData({
      year,
      month
    }, () => {
      this.updateCalendar();
    });
  },

  nextMonth() {
    let year = this.data.year;
    let month = this.data.month + 1;

    if (month > 12) {
      month = 1;
      year++;
    }

    this.setData({
      year,
      month
    }, () => {
      this.updateCalendar();
    });
  },

  goToday() {
    const today = new Date();

    this.setData({
      year: today.getFullYear(),
      month: today.getMonth() + 1,
      todayKey: getDateKey(today),
      selectedDate: getDateKey(today)
    }, () => {
      this.updateCalendar();
    });
  },

  openDiary(e) {
    const id = e.currentTarget.dataset.id;

    if (!id) return;

    wx.navigateTo({
      url: '/pages/detail/detail?id=' + encodeURIComponent(id)
    });
  },

  // 选择日期后去写日记
  goWrite() {
    const date = this.data.selectedDate;

    if (!date) {
      wx.showToast({
        title: '请先选择日期',
        icon: 'none'
      });
      return;
    }

    // navigateTo 支持 query 参数，直接把日期传给写日记页
    wx.navigateTo({
      url: '/pages/editor-form/editor-form?date=' +
        encodeURIComponent(date)
    });
  }
});
