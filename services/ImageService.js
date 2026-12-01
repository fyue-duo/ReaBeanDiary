const {
  MAX_IMAGES,
  MAX_IMAGE_SIZE
} = require('../constants/config');
const { isSafeUserImage } = require('../utils/path');

const ImageService = {

  // 选择图片
  chooseImages(currentImages = []) {
    return new Promise((resolve, reject) => {
      const remaining = MAX_IMAGES - currentImages.length;

      if (remaining <= 0) {
        reject(new Error('最多只能添加9张图片'));
        return;
      }

      wx.chooseMedia({
        count: remaining,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],

        success: async (res) => {
          try {
            const paths = [];

            for (const item of res.tempFiles) {
              if (item.size > MAX_IMAGE_SIZE) {
                continue;
              }

              const path = await this.saveImage(
                item.tempFilePath
              );

              paths.push(path);
            }

            if (!paths.length && res.tempFiles.length) {
              reject(new Error('图片超过大小限制'));
              return;
            }

            resolve(paths);

          } catch (error) {
            reject(error);
          }
        },

        fail: reject
      });
    });
  },

  // 将临时图片复制到持久化目录
  saveImage(tempPath) {
    return new Promise((resolve, reject) => {
      const fs = wx.getFileSystemManager();

      const extension = tempPath.match(/\.[^./]+$/);
      const rawSuffix = extension ? extension[0].toLowerCase() : '.jpg';
      const suffix = ['.jpg', '.jpeg', '.png', '.gif', '.webp']
        .includes(rawSuffix)
        ? rawSuffix
        : '.jpg';

      const targetPath =
        `${wx.env.USER_DATA_PATH}/diary_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${suffix}`;

      fs.copyFile({
        srcPath: tempPath,
        destPath: targetPath,

        success() {
          resolve(targetPath);
        },

        fail(error) {
          reject(error);
        }
      });
    });
  },

  // 删除图片文件
  deleteImage(path) {
    // 只允许 USER_DATA_PATH 下的图片；拒绝 ../ 和网络地址
    if (!isSafeUserImage(path)) {
      return Promise.resolve(false);
    }

    return new Promise(resolve => {
      wx.getFileSystemManager().unlink({
        filePath: path,
        success() {
          resolve(true);
        },
        fail() {
          resolve(false);
        }
      });
    });
  },

  // 删除图片数组中的指定图片
  removeImage(images, index) {
    if (!Array.isArray(images)) return [];

    return images.filter((item, i) => i !== index);
  },

  // 预览图片
  preview(images, current) {
    if (!images || !images.length) return;

    wx.previewImage({
      urls: images,
      current: current || images[0]
    });
  }
};

module.exports = ImageService;