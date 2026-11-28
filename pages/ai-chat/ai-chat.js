const STORAGE_KEY = 'redbean_ai_chat_history';

Page({
  data: {
    messages: [],
    inputText: '',
    style: 'mixed',
    styleName: '三种结合',
    loading: false,
    canSend: false
  },

  onLoad() {
    const saved = wx.getStorageSync(STORAGE_KEY);

    if (Array.isArray(saved)) {
      this.setData({
        messages: saved.slice(-100)
      });
    }
  },

  onHide() {
    this.saveHistory();
  },

  onUnload() {
    this.saveHistory();
  },

  saveHistory() {
    wx.setStorageSync(
      STORAGE_KEY,
      this.data.messages.slice(-100)
    );
  },

  onInput(e) {
    const inputText = e.detail.value || '';

    this.setData({
      inputText,
      canSend: !!inputText.trim()
    });
  },

  changeStyle(e) {
    const style = e.currentTarget.dataset.style;
    const names = {
      mixed: '三种结合',
      gentle: '温柔倾听',
      rational: '理性分析',
      friend: '朋友聊天'
    };

    this.setData({
      style,
      styleName: names[style] || '三种结合'
    });

    wx.showToast({
      title: '已切换陪伴风格',
      icon: 'none'
    });
  },

  createMessage(role, content) {
    return {
      id: Date.now() + '_' + Math.random().toString(36).slice(2),
      role,
      content,
      time: Date.now()
    };
  },

  async sendMessage() {
    const prompt = this.data.inputText.trim();

    if (!prompt || this.data.loading) {
      return;
    }

    if (!wx.cloud || !wx.cloud.callFunction) {
      wx.showToast({
        title: '云开发暂不可用',
        icon: 'none'
      });
      return;
    }

    const oldMessages = this.data.messages;

    const history = oldMessages
      .slice(-12)
      .map(item => ({
        role: item.role,
        content: item.content
      }));

    const userMessage = this.createMessage('user', prompt);

    this.setData({
      messages: [...oldMessages, userMessage],
      inputText: '',
      canSend: false,
      loading: true
    });

    try {
      const result = await wx.cloud.callFunction({
        name: 'aiAssistant',
        data: {
          action: 'chat',
          prompt,
          history,
          style: this.data.style
        }
      });

      const response = result.result || {};

      if (!response.success) {
        throw new Error(response.error || 'AI 暂时没有回应');
      }

      const assistantMessage = this.createMessage(
        'assistant',
        response.reply || '我在听，你可以继续和我说说。'
      );

      this.setData({
        messages: [...this.data.messages, assistantMessage]
      });

      this.saveHistory();

    } catch (error) {
      console.error('AI 聊天失败：', error);

      wx.showToast({
        title: error.message || '连接失败，请稍后重试',
        icon: 'none',
        duration: 2500
      });

    } finally {
      this.setData({
        loading: false
      });
    }
  },

  async analyzeMood() {
    if (this.data.loading) {
      return;
    }

    const userMessages = this.data.messages
      .filter(item => item.role === 'user')
      .slice(-8)
      .map(item => item.content);

    if (userMessages.length === 0) {
      wx.showToast({
        title: '先和红豆聊几句吧',
        icon: 'none'
      });
      return;
    }

    const prompt = userMessages.join('\n');

    this.setData({
      loading: true
    });

    wx.showLoading({
      title: '正在分析心情...'
    });

    try {
      const result = await wx.cloud.callFunction({
        name: 'aiAssistant',
        data: {
          action: 'analyze',
          prompt,
          style: this.data.style
        }
      });

      const response = result.result || {};

      if (!response.success || !response.analysis) {
        throw new Error(response.error || '心情分析失败');
      }

      const analysis = response.analysis;

      wx.showModal({
        title: '🌷 你的心情小报告',
        content:
          '主要情绪：' + (analysis.mood || '暂未识别') +
          '\n\n情绪程度：' + (analysis.intensity || '暂未判断') +
          '\n\n红豆的理解：' + (analysis.analysis || '暂时无法分析') +
          '\n\n给你的小建议：' + (analysis.suggestion || '先好好照顾自己。'),
        showCancel: false,
        confirmText: '我知道啦'
      });

    } catch (error) {
      console.error('心情分析失败：', error);

      wx.showToast({
        title: error.message || '分析失败，请稍后再试',
        icon: 'none',
        duration: 2500
      });

    } finally {
      wx.hideLoading();

      this.setData({
        loading: false
      });
    }
  },

  clearHistory() {
    wx.showModal({
      title: '清空聊天记录',
      content: '清空后，手机中保存的聊天记录将被删除，确定继续吗？',
      confirmText: '清空',
      confirmColor: '#D9799D',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            messages: []
          });

          wx.removeStorageSync(STORAGE_KEY);

          wx.showToast({
            title: '聊天记录已清空',
            icon: 'success'
          });
        }
      }
    });
  }
});
