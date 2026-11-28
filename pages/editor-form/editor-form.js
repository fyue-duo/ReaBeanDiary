const DiaryService = require('../../services/DiaryService');
const ImageService = require('../../services/ImageService');
const { formatDate } = require('../../utils/date');

// 日期字符串（YYYY-MM-DD）转时间戳
// 用中午 12:00，避免时区/夏令时导致日期串位
function dateToTimestamp(dateString) {
  if (!dateString || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return Date.now();
  }

  const parts = dateString.split('-');

  return new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2]),
    12, 0, 0
  ).getTime();
}

Page({
  data: {
    id: '',
    title: '',
    content: '',
    mood: '',
    weather: '',
    tags: [],
    tagInput: '',
    images: [],
    originalImages: [],
    isPrivate: true,
    isPinned: false,
    isEdit: false,
    diaryDate: '',

    moods: [
      { name: '开心', emoji: '😊' },
      { name: '快乐', emoji: '🥰' },
      { name: '平静', emoji: '😌' },
      { name: '难过', emoji: '😢' },
      { name: '生气', emoji: '😠' },
      { name: '疲惫', emoji: '😴' }
    ],

    weathers: [
      { name: '晴天', emoji: '☀️' },
      { name: '多云', emoji: '⛅' },
      { name: '阴天', emoji: '☁️' },
      { name: '下雨', emoji: '🌧️' },
      { name: '下雪', emoji: '❄️' }
    ]
  },

  onLoad(options) {
    const today = formatDate(new Date());
    const dateFromCalendar =
      options && /^\d{4}-\d{2}-\d{2}$/.test(options.date || '')
        ? options.date
        : '';

    this.setData({
      diaryDate: dateFromCalendar || today
    });

    // 编辑已有日记
    if (options && options.id) {
      this.loadDiary(options.id);
      return;
    }

    // 有日历日期时，不覆盖草稿里的旧日期
    this.loadDraft(!dateFromCalendar);
  },

  loadDiary(id) {
    const diary = DiaryService.getById(id);

    if (!diary) {
      wx.showToast({
        title: '没有找到这篇日记',
        icon: 'none'
      });
      return;
    }

    const images = Array.isArray(diary.images) ? diary.images : [];

    this.setData({
      id: diary.id,
      title: diary.title || '',
      content: diary.content || '',
      mood: diary.mood || '',
      weather: diary.weather || '',
      tags: Array.isArray(diary.tags) ? diary.tags : [],
      images,
      originalImages: images.slice(),
      isPrivate: diary.isPrivate !== false,
      isPinned: !!diary.isPinned,
      isEdit: true,
      diaryDate: formatDate(new Date(diary.createdAt))
    });
  },

  loadDraft(useDraftDate = true) {
    const draft = DiaryService.getDraft();

    if (!draft) return;

    this.setData({
      title: draft.title || '',
      content: draft.content || '',
      mood: draft.mood || '',
      weather: draft.weather || '',
      tags: Array.isArray(draft.tags) ? draft.tags : [],
      images: Array.isArray(draft.images) ? draft.images : [],
      originalImages: [],
      isPrivate: draft.isPrivate !== false,
      diaryDate: useDraftDate && draft.diaryDate
        ? draft.diaryDate
        : this.data.diaryDate
    });
  },

  onTitleInput(e) {
    this.setData({
      title: e.detail.value
    });
  },

  onContentInput(e) {
    this.setData({
      content: e.detail.value
    });
  },

  chooseMood(e) {
    this.setData({
      mood: e.currentTarget.dataset.name
    });
  },

  chooseWeather(e) {
    this.setData({
      weather: e.currentTarget.dataset.name
    });
  },

  onTagInput(e) {
    this.setData({
      tagInput: e.detail.value
    });
  },

  addTag() {
    const tag = this.data.tagInput.trim();

    if (!tag) {
      wx.showToast({
        title: '先输入标签内容',
        icon: 'none'
      });
      return;
    }

    if (this.data.tags.includes(tag)) {
      wx.showToast({
        title: '这个标签已经添加了',
        icon: 'none'
      });
      return;
    }

    this.setData({
      tags: [...this.data.tags, tag],
      tagInput: ''
    });
  },

  removeTag(e) {
    const index = e.currentTarget.dataset.index;
    const tags = [...this.data.tags];

    tags.splice(index, 1);

    this.setData({ tags });
  },

  togglePrivate() {
    this.setData({
      isPrivate: !this.data.isPrivate
    });
  },

  // 选择图片
  async chooseImages() {
    try {
      const paths = await ImageService.chooseImages(this.data.images);

      this.setData({
        images: [...this.data.images, ...paths]
      });
    } catch (error) {
      wx.showToast({
        title: error.message || '选择图片失败',
        icon: 'none'
      });
    }
  },

  removeImage(e) {
    const index = Number(e.currentTarget.dataset.index);

    this.setData({
      images: ImageService.removeImage(this.data.images, index)
    });
  },

  previewImage(e) {
    const src = e.currentTarget.dataset.src;

    ImageService.preview(this.data.images, src);
  },

  // 保存成功后，删除用户移除掉的旧图片文件
  cleanupRemovedImages() {
    const kept = new Set(this.data.images || []);

    (this.data.originalImages || []).forEach(path => {
      if (!kept.has(path)) {
        ImageService.deleteImage(path);
      }
    });
  },

  saveDiary() {
    const {
      id,
      title,
      content,
      mood,
      weather,
      tags,
      images,
      isPrivate,
      isPinned,
      diaryDate
    } = this.data;

    if (!title.trim() && !content.trim()) {
      wx.showToast({
        title: '先写点内容再保存吧',
        icon: 'none'
      });
      return;
    }

    const saveDate = diaryDate || formatDate(new Date());

    const diaryData = {
      title: title.trim() || '无标题日记',
      content: content.trim(),
      mood,
      weather,
      tags,
      images,
      location: '',
      isPrivate,
      isPinned,
      createdAt: dateToTimestamp(saveDate)
    };

    let result;

    if (id) {
      result = DiaryService.update(id, diaryData);
    } else {
      result = DiaryService.create(diaryData);
    }

    if (!result || !result.success) {
      wx.showToast({
        title: (result && result.message) || '保存失败',
        icon: 'none'
      });
      return;
    }

    DiaryService.clearDraft();

    wx.showToast({
      title: '已保存到 ' + saveDate,
      icon: 'success'
    });

    setTimeout(() => {
      // 保存成功后清理被移除的旧图片，并重置表单
      this.cleanupRemovedImages();
      this.resetForm();

      wx.navigateBack({
        delta: 1,
        fail: () => {
          wx.switchTab({
            url: '/pages/calendar/calendar'
          });
        }
      });
    }, 500);
  },

  resetForm() {
    this.setData({
      id: '',
      title: '',
      content: '',
      mood: '',
      weather: '',
      tags: [],
      tagInput: '',
      images: [],
      originalImages: [],
      isPrivate: true,
      isPinned: false,
      isEdit: false,
      diaryDate: formatDate(new Date())
    });
  },

  saveDraft() {
    const result = DiaryService.saveDraft({
      title: this.data.title,
      content: this.data.content,
      mood: this.data.mood,
      weather: this.data.weather,
      tags: this.data.tags,
      images: this.data.images,
      isPrivate: this.data.isPrivate,
      diaryDate: this.data.diaryDate
    });

    if (result) {
      wx.showToast({
        title: '草稿已保存',
        icon: 'success'
      });
    } else {
      wx.showToast({
        title: '草稿保存失败',
        icon: 'none'
      });
    }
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
