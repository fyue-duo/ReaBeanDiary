function createId() {
  return 'diary_' +
    Date.now().toString(36) +
    '_' +
    Math.random().toString(36).substring(2, 10);
}

module.exports = {
  createId
};