const DiaryService = require('../../services/DiaryService');
const ImageService = require('../../services/ImageService');
const {
  MAX_BACKUP_FILE_SIZE,
  MAX_BACKUP_DIARIES,
  sanitizeDiary,
  validateBackupPayload
} = require('../../utils/backup');
const { isSafeUserFile } = require('../../utils/path');

Page({
  data: {
    nickname: '今天也要开心呀',
    signature: '把生活写成温柔的诗 🌷',
    avatarUrl: '',
    totalCount: 0,
    recordDays: 0,
    version: '1.0.0'
  },

  onShow() {
    this.loadUserInfo();
    this.loadNickname();
    this.loadAvatar();
  },

  // 读取昵称
  loadNickname() {
    const nickname = wx.getStorageSync('diary_nickname');

    if (nickname) {
      this.setData({ nickname });
    }
  },

  // 读取头像
  loadAvatar() {
    const avatarUrl = wx.getStorageSync('diary_avatar');

    if (avatarUrl) {
      this.setData({ avatarUrl });
    }
  },

  // 选择头像
  chooseAvatar() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album'],

      success: (res) => {
        const tempFilePath = res.tempFilePaths[0];

        wx.saveFile({
          tempFilePath,

          success: (saveRes) => {
            const avatarUrl = saveRes.savedFilePath;

            wx.setStorageSync('diary_avatar', avatarUrl);
            this.setData({ avatarUrl });

            wx.showToast({
              title: '头像更换成功',
              icon: 'success'
            });
          },

          fail: () => {
            wx.showToast({
              title: '头像保存失败',
              icon: 'none'
            });
          }
        });
      },

      fail: (err) => {
        if (err.errMsg && err.errMsg.indexOf('cancel') !== -1) {
          return;
        }

        wx.showToast({
          title: '选择图片失败',
          icon: 'none'
        });
      }
    });
  },

  // 加载日记统计
  loadUserInfo() {
    const diaries = DiaryService.getAll() || [];

    const dateSet = new Set(
      diaries
        .filter(item => item && item.createdAt)
        .map(item => {
          const date = new Date(item.createdAt);
          return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
        })
    );

    this.setData({
      totalCount: diaries.length,
      recordDays: dateSet.size
    });
  },

  // 修改昵称
  editNickname() {
    wx.showModal({
      title: '修改昵称',
      editable: true,
      placeholderText: '请输入你的昵称',
      content: this.data.nickname,

      success: (res) => {
        if (res.confirm && res.content && res.content.trim()) {
          const nickname = res.content.trim();

          wx.setStorageSync('diary_nickname', nickname);
          this.setData({ nickname });

          wx.showToast({
            title: '修改成功',
            icon: 'success'
          });
        }
      }
    });
  },

  // 关于红豆日记
  showAbout() {
    wx.showModal({
      title: '关于红豆日记',
      content: '红豆日记，记录生活里的每一份温柔。版本：' + this.data.version,
      showCancel: false
    });
  },

  // 创建备份
createBackup() {
  wx.showModal({
    title: '创建日记备份',
    content: '将备份全部日记、草稿、标签和设置，并保存到小程序本地。',
    confirmText: '开始备份',
    confirmColor: '#DF83A7',

    success: (res) => {
      if (!res.confirm) return;

      try {
        const db = DiaryService.getSnapshot();
        const databaseCopy = JSON.parse(JSON.stringify(db));

        const backupData = {
          app: '红豆日记',
          backupVersion: 1,
          createdAt: Date.now(),
          database: databaseCopy
        };

        const content = JSON.stringify(backupData, null, 2);

        const fileName = 'hongdou-backup-' +
          Date.now() + '.json';

        const filePath =
          wx.env.USER_DATA_PATH + '/' + fileName;

        const fs = wx.getFileSystemManager();

        // 删除上一次的备份文件，避免本地文件无限累积
        const oldBackupPath = wx.getStorageSync('diary_latest_backup_path');

        if (
          oldBackupPath &&
          isSafeUserFile(oldBackupPath, ['.json'])
        ) {
          try {
            fs.unlinkSync(oldBackupPath);
          } catch (error) {
            // 旧文件可能已经不存在，忽略
          }
        }

        fs.writeFile({
          filePath,
          data: content,
          encoding: 'utf8',

          success: () => {
            // 记住最近一次备份文件
            wx.setStorageSync('diary_latest_backup_path', filePath);
            wx.setStorageSync('diary_latest_backup_name', fileName);

            wx.showModal({
              title: '备份成功',
              content: '备份文件已经保存在小程序本地。接下来请点击「分享最近一次备份」，发送到微信。',
              showCancel: false,
              confirmColor: '#DF83A7'
            });
          },

          fail: (err) => {
            console.error('备份文件写入失败：', err);

            wx.showToast({
              title: '备份文件保存失败',
              icon: 'none'
            });
          }
        });

      } catch (error) {
        console.error('创建备份失败：', error);

        wx.showToast({
          title: '备份失败',
          icon: 'none'
        });
      }
    }
  });
},

// 分享最近一次备份
shareLatestBackup() {
  const filePath = wx.getStorageSync('diary_latest_backup_path');
  const fileName = wx.getStorageSync('diary_latest_backup_name');

  if (!filePath || !fileName) {
    wx.showModal({
      title: '还没有备份',
      content: '请先点击「备份我的日记」，生成备份文件。',
      showCancel: false
    });
    return;
  }

  if (!isSafeUserFile(filePath, ['.json'])) {
    wx.showModal({
      title: '备份文件不存在',
      content: '备份文件可能已被清理，请重新备份一次。',
      showCancel: false
    });
    return;
  }

  if (!wx.shareFileMessage) {
    wx.showModal({
      title: '暂不支持文件分享',
      content: '当前微信环境不支持直接分享文件，请升级微信或更换真机环境测试。',
      showCancel: false
    });
    return;
  }

  // 直接在用户点击事件中调用分享接口
  wx.shareFileMessage({
    filePath: filePath,
    fileName: fileName,

    success: () => {
      wx.showToast({
        title: '分享成功',
        icon: 'success'
      });
    },

    fail: (err) => {
      console.error('微信文件分享失败：', err);

      wx.showModal({
        title: '分享失败',
        content: '微信返回错误：' + (err.errMsg || '未知错误') +
          '。备份文件仍保存在小程序本地。',
        showCancel: false
      });
    }
  });
},
  // 选择并恢复备份
  importBackup() {
    wx.showModal({
      title: '恢复日记备份',
      content: '请从微信聊天文件中选择以前导出的红豆日记 JSON 备份。恢复时会合并日记，不会直接覆盖现有日记。',
      confirmText: '选择文件',
      confirmColor: '#DF83A7',

      success: (res) => {
        if (!res.confirm) return;

        wx.chooseMessageFile({
          count: 1,
          type: 'file',
          extension: ['json'],

          success: (fileRes) => {
            const file = fileRes.tempFiles[0];

            if (file.size > MAX_BACKUP_FILE_SIZE) {
              wx.showModal({
                title: '备份文件过大',
                content: '备份文件超过 10MB，无法导入。',
                showCancel: false
              });
              return;
            }

            const filePath = file.path;

            const fs = wx.getFileSystemManager();

            fs.readFile({
              filePath,
              encoding: 'utf8',

              success: (readRes) => {
                this.restoreBackup(readRes.data);
              },

              fail: () => {
                wx.showToast({
                  title: '读取备份文件失败',
                  icon: 'none'
                });
              }
            });
          },

          fail: (err) => {
            if (err.errMsg && err.errMsg.indexOf('cancel') !== -1) {
              return;
            }

            wx.showToast({
              title: '选择文件失败',
              icon: 'none'
            });
          }
        });
      }
    });
  },

  // 检查并合并备份
  restoreBackup(fileContent) {
    let backup;

    try {
      backup = JSON.parse(fileContent);
    } catch (error) {
      wx.showModal({
        title: '文件格式错误',
        content: '无法读取这个文件，请选择红豆日记导出的 JSON 备份。',
        showCancel: false
      });
      return;
    }

    if (!validateBackupPayload(backup)) {
      wx.showModal({
        title: '备份文件无效',
        content: '文件内容不符合红豆日记备份格式，没有修改现有数据。',
        showCancel: false
      });
      return;
    }

    const importedDiaries = backup.database.diaries;

    if (importedDiaries.length > MAX_BACKUP_DIARIES) {
      wx.showModal({
        title: '备份数据过多',
        content: '一次最多恢复 ' + MAX_BACKUP_DIARIES + ' 篇日记。',
        showCancel: false
      });
      return;
    }

    // 逐条清洗：id 和 createdAt 必须有效，其余字段限制类型和长度
    const sanitizedDiaries = importedDiaries.map(
      item => sanitizeDiary(item, wx.env.USER_DATA_PATH)
    );

    if (sanitizedDiaries.some(item => !item)) {
      wx.showModal({
        title: '备份数据异常',
        content: '备份中存在无效的日记记录，为保护现有数据，本次没有导入任何内容。',
        showCancel: false
      });
      return;
    }

    wx.showModal({
      title: '确认恢复备份',
      content: '备份中共有 ' + importedDiaries.length +
        ' 篇日记。系统将自动跳过重复 ID 的日记，只添加本地没有的日记。是否继续？',
      confirmText: '确认恢复',
      cancelText: '暂不恢复',
      confirmColor: '#DF83A7',

      success: (res) => {
        if (!res.confirm) return;

        try {
          // 按 ID 去重导入，草稿和设置保留本机的
          const result = DiaryService.importDiaries(sanitizedDiaries);

          DiaryService.mergeTags(backup.database.tags);

          this.loadUserInfo();

          if (result.failed > 0) {
            wx.showModal({
              title: '部分恢复失败',
              content: '成功新增 ' + result.added +
                ' 篇，' + result.failed +
                ' 篇因本地存储空间不足写入失败。原有日记未受影响。',
              showCancel: false
            });
            return;
          }

          wx.showModal({
            title: '恢复完成',
            content: '成功新增 ' + result.added +
              ' 篇日记，跳过 ' +
              (sanitizedDiaries.length - result.added) +
              ' 篇重复日记。现有日记已保留。',
            showCancel: false
          });

        } catch (error) {
          console.error('恢复备份失败：', error);

          wx.showToast({
            title: '恢复失败',
            icon: 'none'
          });
        }
      }
    });
  },

  // 清空日记
  // 进入红豆 AI 心情陪伴
  openAIChat() {
    wx.navigateTo({
      url: '/pages/ai-chat/ai-chat',

      fail: (err) => {
        console.error('进入 AI 页面失败：', err);

        wx.showToast({
          title: '打开 AI 页面失败',
          icon: 'none'
        });
      }
    });
  },
  clearDiaries() {
    wx.showModal({
      title: '清空日记',
      content: '确定清空所有日记吗？此操作不可恢复，请谨慎操作。',
      confirmText: '确定清空',
      confirmColor: '#E58BA9',

      success: (res) => {
        if (res.confirm) {
          // 先清理日记关联的图片文件，避免留下孤儿文件
          const diaries = DiaryService.getAll();

          diaries.forEach(diary => {
            (diary.images || []).forEach(path => {
              ImageService.deleteImage(path);
            });
          });

          const result = DiaryService.clearAll();

          if (result) {
            wx.showToast({
              title: '已清空',
              icon: 'success'
            });

            this.loadUserInfo();
          } else {
            wx.showToast({
              title: '清空失败',
              icon: 'none'
            });
          }
        }
      }
    });
  }
});