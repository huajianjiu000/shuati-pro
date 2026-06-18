// 本地存储管理
const STORAGE_KEYS = {
  WRONG_LIST: 'wrong_list',
  QUIZ_HISTORY: 'quiz_history',
  PRACTICE_PROGRESS: 'practice_progress',
  EXAM_RESULTS: 'exam_results',
  IS_VIP: 'is_vip',
  TOKEN: 'token'
};

function get(key) {
  return wx.getStorageSync(key) || null;
}

function set(key, value) {
  wx.setStorageSync(key, value);
}

function addWrong(quizId, question) {
  const list = get(STORAGE_KEYS.WRONG_LIST) || {};
  if (!list[quizId]) list[quizId] = [];
  const exists = list[quizId].find(q => q.id === question.id);
  if (!exists) {
    list[quizId].push({ ...question, wrongTime: Date.now() });
    set(STORAGE_KEYS.WRONG_LIST, list);
  }
}

function removeWrong(quizId, questionId) {
  const list = get(STORAGE_KEYS.WRONG_LIST) || {};
  if (list[quizId]) {
    list[quizId] = list[quizId].filter(q => q.id !== questionId);
    set(STORAGE_KEYS.WRONG_LIST, list);
  }
}

function getWrongList(quizId) {
  const list = get(STORAGE_KEYS.WRONG_LIST) || {};
  return list[quizId] || [];
}

function saveProgress(quizId, progress) {
  const all = get(STORAGE_KEYS.PRACTICE_PROGRESS) || {};
  all[quizId] = progress;
  set(STORAGE_KEYS.PRACTICE_PROGRESS, all);
}

function getProgress(quizId) {
  const all = get(STORAGE_KEYS.PRACTICE_PROGRESS) || {};
  return all[quizId] || { current: 0, correct: 0, total: 0 };
}

module.exports = { STORAGE_KEYS, get, set, addWrong, removeWrong, getWrongList, saveProgress, getProgress };
