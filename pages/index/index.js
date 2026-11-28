const DiaryService = require('../../services/DiaryService');

Page({
  data: {
    diaries: [],
    displayDiaries: [],
    searchKeyword: '',
    currentFilter: 'all',
    totalCount: 0,
    todayCount: 0,
    hasDiaries: false,
    todayText: '',
    greeting: '今天也要好好记录生活呀',
    filters: [
      { label: '全部日记', value: 'all' },
      { label: '置顶日记', value: 'pinned' }
    ]
  },

  // 页面加载
  onLoad() {
    this.setTodayText();
    this.setGreeting();
  },

  // 每次返回首页时重新读取日记
  onShow() {
    this.loadDiaries();

    // 如果使用的是微信自定义 TabBar，自动选中首页
    const tabBar = this.getTabBar && this.getTabBar();

    if (tabBar && typeof tabBar.setSelected === 'function') {
      tabBar.setSelected(0);
    }
  },

  // 设置今天的日期
  setTodayText() {
    const now = new Date();
    const weekNames = [
      '星期日',
      '星期一',
      '星期二',
      '星期三',
      '星期四',
      '星期五',
      '星期六'
    ];

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    this.setData({
      todayText: `${year}年${month}月${day}日 ${weekNames[now.getDay()]}`
    });
  },

  // 根据时间显示问候语
  setGreeting() {
    const hour = new Date().getHours();
    let greeting = '今天也要好好记录生活呀';

    if (hour >= 5 && hour < 11) {
      greeting = '早上好，愿今天有好心情 ☀️';
    } else if (hour >= 11 && hour < 14) {
      greeting = '中午好，记得好好吃饭呀 🍚';
    } else if (hour >= 14 && hour < 18) {
      greeting = '下午好，给生活留一点小美好 🌷';
    } else if (hour >= 18 && hour < 22) {
      greeting = '晚上好，今天有什么想记录的？';
    } else {
      greeting = '夜深了，也别忘记照顾自己 🌙';
    }

    this.setData({ greeting });
  },

  // 读取全部日记
  loadDiaries() {
    try {
      const diaries = DiaryService.getAll() || [];
      const now = new Date();

      const todayStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      ).getTime();

      const tomorrowStart = todayStart + 24 * 60 * 60 * 1000;

      const todayCount = diaries.filter(item => {
        return item.createdAt >= todayStart &&
          item.createdAt < tomorrowStart;
      }).length;

      const formattedDiaries = diaries.map(item => {
        return {
          ...item,
          displayDate: this.formatDiaryDate(item.createdAt),
          displayTime: this.formatDiaryTime(item.createdAt),
          preview: this.getPreview(item.content),
          moodEmoji: this.getMoodEmoji(item.mood),
          imageCount: Array.isArray(item.images) ? item.images.length : 0,
          tags: Array.isArray(item.tags) ? item.tags : []
        };
      });

      this.setData({
        diaries: formattedDiaries,
        totalCount: formattedDiaries.length,
        todayCount,
        hasDiaries: formattedDiaries.length > 0
      });

      this.applyFilter();
    } catch (error) {
      console.error('读取日记失败：', error);

      this.setData({
        diaries: [],
        displayDiaries: [],
        totalCount: 0,
        todayCount: 0,
        hasDiaries: false
      });

      wx.showToast({
        title: '读取日记失败',
        icon: 'none'
      });
    }
  },

  // 格式化日记日期
  formatDiaryDate(timestamp) {
    if (!timestamp) return '';

    const date = new Date(timestamp);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${month}月${day}日`;
  },

  // 格式化日记时间
  formatDiaryTime(timestamp) {
    if (!timestamp) return '';

    const date = new Date(timestamp);
    const hour = String(date.getHours()).padStart(2, '0');
    const minute = String(date.getMinutes()).padStart(2, '0');

    return `${hour}:${minute}`;
  },

  // 获取内容预览
  getPreview(content) {
    if (!content) return '这篇日记还没有写下内容……';

    const text = String(content).replace(/\s+/g, ' ').trim();

    if (text.length > 90) {
      return `${text.slice(0, 90)}...`;
    }

    return text;
  },

  // 根据心情返回表情
  getMoodEmoji(mood) {
    const moodMap = {
      happy: '😊',
      excited: '🥰',
      calm: '😌',
      sad: '🥺',
      angry: '😤',
      tired: '😴',
      anxious: '😟',
      开心: '😊',
      快乐: '🥰',
      幸福: '💕',
      平静: '😌',
      难过: '🥺',
      生气: '😤',
      疲惫: '😴',
      焦虑: '😟'
    };

    return moodMap[mood] || '🌷';
  },

  // 搜索框输入
  onSearchInput(event) {
    const keyword = event.detail.value || '';

    this.setData({
      searchKeyword: keyword
    });

    this.applyFilter();
  },

  // 清空搜索
  clearSearch() {
    this.setData({
      searchKeyword: ''
    });

    this.applyFilter();
  },

  // 切换日记筛选
  changeFilter(event) {
    const filter = event.currentTarget.dataset.filter;

    this.setData({
      currentFilter: filter
    });

    this.applyFilter();
  },

  // 执行搜索和筛选
  applyFilter() {
    const keyword = (this.data.searchKeyword || '')
      .trim()
      .toLowerCase();

    let result = this.data.diaries.slice();

    if (this.data.currentFilter === 'pinned') {
      result = result.filter(item => item.isPinned);
    }

    if (keyword) {
      result = result.filter(item => {
        const title = String(item.title || '').toLowerCase();
        const content = String(item.content || '').toLowerCase();
        const tags = (item.tags || []).join(' ').toLowerCase();

        return title.includes(keyword) ||
          content.includes(keyword) ||
          tags.includes(keyword);
      });
    }

    this.setData({
      displayDiaries: result
    });
  },

  // 点击日记卡片，进入详情页
  openDiary(event) {
    const id = event.currentTarget.dataset.id;

    if (!id) return;

    wx.navigateTo({
      url: `/pages/detail/detail?id=${encodeURIComponent(id)}`
    });
  },

  // 新建日记
  createDiary() {
    wx.navigateTo({
      url: '/pages/editor-form/editor-form'
    });
  },

  // 跳转日历
  goCalendar() {
    wx.switchTab({
      url: '/pages/calendar/calendar'
    });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadDiaries();
    this.setGreeting();
    wx.stopPullDownRefresh();
  },

  // 分享
  onShareAppMessage() {
    return {
      title: '红豆日记，把生活里的小美好收藏起来',
      path: '/pages/index/index'
    };
  }
});