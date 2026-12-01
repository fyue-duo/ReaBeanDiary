function getUserRoot() {
  if (
    typeof wx === 'undefined' ||
    !wx.env ||
    !wx.env.USER_DATA_PATH
  ) {
    return '';
  }

  return String(wx.env.USER_DATA_PATH).replace(/\/$/, '') + '/';
}

function isSafeUserFile(path, extensions) {
  if (typeof path !== 'string' || !path) return false;

  const root = getUserRoot();
  if (!root || !path.startsWith(root)) return false;
  if (path.includes('..')) return false;

  if (Array.isArray(extensions) && extensions.length) {
    const lower = path.toLowerCase();
    return extensions.some(ext => lower.endsWith(String(ext).toLowerCase()));
  }

  return true;
}

function isSafeUserImage(path, root) {
  if (typeof path !== 'string' || !path) return false;

  if (path.includes('..')) return false;

  const base = root
    ? String(root).replace(/\/$/, '') + '/'
    : getUserRoot();

  if (!base || !path.startsWith(base)) return false;

  return /\.(jpg|jpeg|png|gif|webp)$/i.test(path);
}

module.exports = {
  getUserRoot,
  isSafeUserFile,
  isSafeUserImage
};