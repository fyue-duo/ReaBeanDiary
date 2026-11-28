const DiaryService = require('../../services/DiaryService');
const ImageService = require('../../services/ImageService');

Page({
  data: {
    diary: null,
    loading: true,
    moodEmoji: '',
    weatherEmoji: '',
    dateText: '',
    timeText: ''
  },

  onLoad(options) {
    this.diaryId = options.id || '';
    this.loadDiary();
  },

  onShow() {
    if (this.diaryId) {
      this.loadDiary();
    }
  },

  loadDiary() {
    if (!this.diaryId) {
      this.setData({ loading: false });
      wx.showToast({
        title: '没有找到日记编号',
        icon: 'none'
      });
      return;
    }

    const diary = DiaryService.getById(this.diaryId);

    if (!diary) {
      this.setData({
        diary: null,
        loading: false
      });

      wx.showToast({
        title: '这篇日记不存在',
        icon: 'none'
      });
      return;
    }

    const date = new Date(diary.createdAt);

    const dateText =
      date.getFullYear() + '年' +
      (date.getMonth() + 1) + '月' +
      date.getDate() + '日';

    const timeText =
      String(date.getHours()).padStart(2, '0') + ':' +
      String(date.getMinutes()).padStart(2, '0');

    const moodMap = {
      开心: '😊',
      快乐: '🥰',
      平静: '😌',
      难过: '😢',
      生气: '😠',
      疲惫: '😴'
    };

    const weatherMap = {
      晴天: '☀️',
      多云: '⛅',
      阴天: '☁️',
      下雨: '🌧️',
      下雪: '❄️'
    };

    this.setData({
      diary,
      loading: false,
      dateText,
      timeText,
      moodEmoji: moodMap[diary.mood] || '🌷',
      weatherEmoji: weatherMap[diary.weather] || '🌤️'
    });
  },

  editDiary() {
    const id = this.data.diary && this.data.diary.id || this.diaryId;
  
    if (!id) {
      wx.showToast({
        title: '没有获取到日记编号',
        icon: 'none'
      });
      return;
    }
  
    wx.navigateTo({
      url: '/pages/editor-form/editor-form?id=' + encodeURIComponent(id),
      fail: (err) => {
        console.error('进入编辑页面失败：', err);
        wx.showToast({
          title: '打开编辑页面失败',
          icon: 'none'
        });
      }
    });
  },

  togglePinned() {
    const diary = this.data.diary;
    if (!diary) return;

    const result = DiaryService.update(diary.id, {
      isPinned: !diary.isPinned
    });

    if (result && result.success) {
      wx.showToast({
        title: diary.isPinned ? '已取消置顶' : '已置顶',
        icon: 'success'
      });

      this.loadDiary();
    } else {
      wx.showToast({
        title: (result && result.message) || '操作失败',
        icon: 'none'
      });
    }
  },

  deleteDiary() {
    const diary = this.data.diary;
    if (!diary) return;

    wx.showModal({
      title: '删除这篇日记？',
      content: '删除后将无法恢复，确定要删除吗？',
      confirmText: '删除',
      confirmColor: '#e58ba8',
      success: (res) => {
        if (!res.confirm) return;

        const result = DiaryService.delete(diary.id);

        if (result && result.success) {
          // 删除日记关联的图片文件
          (diary.images || []).forEach(path => {
            ImageService.deleteImage(path);
          });

          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });

          setTimeout(() => {
            wx.navigateBack({
              delta: 1,
              fail: () => {
                wx.switchTab({
                  url: '/pages/index/index'
                });
              }
            });
          }, 500);
        } else {
          wx.showToast({
            title: (result && result.message) || '删除失败',
            icon: 'none'
          });
        }
      }
    });
  },

  previewImage(e) {
    const images = this.data.diary && this.data.diary.images
      ? this.data.diary.images
      : [];

    const current = e.currentTarget.dataset.src;

    if (!images.length) return;

    wx.previewImage({
      current,
      urls: images
    });
  },

  goBack() {
    wx.navigateBack({
      delta: 1,
      fail: () => {
        wx.switchTab({
          url: '/pages/index/index'
        });
      }
    });
  }
});