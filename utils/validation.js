function validateDiary(diary) {
  if (!diary) {
    return {
      valid: false,
      message: '日记数据不能为空'
    };
  }

  if (
    !diary.title ||
    !diary.title.trim()
  ) {
    if (
      !diary.content ||
      !diary.content.trim()
    ) {
      return {
        valid: false,
        message: '请至少填写标题或正文'
      };
    }
  }

  if (diary.title && diary.title.length > 100) {
    return {
      valid: false,
      message: '标题不能超过100个字符'
    };
  }

  if (diary.content && diary.content.length > 20000) {
    return {
      valid: false,
      message: '正文不能超过20000个字符'
    };
  }

  if (
    Array.isArray(diary.images) &&
    diary.images.length > 9
  ) {
    return {
      valid: false,
      message: '最多添加9张图片'
    };
  }

  return {
    valid: true,
    message: ''
  };
}

module.exports = {
  validateDiary
};