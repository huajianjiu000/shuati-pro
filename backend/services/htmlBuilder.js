const fs = require('fs');
const path = require('path');

/**
 * Build a standalone HTML quiz page with embedded questions, CSS, and JS
 * Style reference: 磨题帮 APP - clean, minimal, mobile-friendly
 */
async function buildHtmlQuiz(quizId, quizName, questions) {
  const outputDir = path.join(__dirname, '..', 'public', 'quizzes');
  const filePath = path.join(outputDir, quizId + '.html');

  const html = generateHtmlQuiz(quizId, quizName, questions);
  fs.writeFileSync(filePath, html, 'utf8');
  return filePath;
}

function generateHtmlQuiz(quizId, quizName, questions) {
  const questionsJson = JSON.stringify(questions);

  return '<!DOCTYPE html>' + '\n' +
'<html lang="zh-CN">' + '\n' +
'<head>' + '\n' +
'<meta charset="UTF-8">' + '\n' +
'<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">' + '\n' +
'<title>' + escapeHtml(quizName) + ' - 刷题Pro</title>' + '\n' +
'<style>' + getQuizCSS() + '</style>' + '\n' +
'</head>' + '\n' +
'<body>' + '\n' +
'<div id="app"></div>' + '\n' +
'<script>' + '\n' +
'window.__QUIZ_DATA__ = ' + questionsJson + ';' + '\n' +
'window.__QUIZ_NAME__ = "' + escapeHtml(quizName) + '";' + '\n' +
getQuizJS() + '\n' +
'</script>' + '\n' +
'</body>' + '\n' +
'</html>';
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function getQuizCSS() {
  return `
* { margin: 0; padding: 0; box-sizing: border-box; }
body {
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif;
  background: #f5f6f8;
  color: #333;
  font-size: 15px;
  line-height: 1.6;
  -webkit-tap-highlight-color: transparent;
}
.app { max-width: 600px; margin: 0 auto; min-height: 100vh; background: #f5f6f8; }

/* Navigation bar */
.nav { position: sticky; top: 0; z-index: 100; background: #1a73e8; color: #fff; padding: 12px 16px; display: flex; align-items: center; gap: 12px; }
.nav-back { font-size: 20px; cursor: pointer; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border-radius: 50%; }
.nav-back:active { background: rgba(255,255,255,0.15); }
.nav-title { flex: 1; font-size: 17px; font-weight: 600; text-align: center; }
.nav-action { font-size: 14px; cursor: pointer; padding: 6px 12px; border-radius: 6px; }
.nav-action:active { background: rgba(255,255,255,0.15); }

/* Mode tabs */
.mode-tabs { display: flex; background: #fff; border-bottom: 1px solid #eee; }
.mode-tab { flex: 1; text-align: center; padding: 14px 0; font-size: 14px; color: #666; cursor: pointer; position: relative; transition: color 0.2s; }
.mode-tab.active { color: #1a73e8; font-weight: 600; }
.mode-tab.active::after { content: ""; position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); width: 24px; height: 2px; background: #1a73e8; border-radius: 1px; }

/* Progress bar */
.progress-wrap { padding: 12px 16px; }
.progress-bar { height: 4px; background: #e0e0e0; border-radius: 2px; overflow: hidden; }
.progress-fill { height: 100%; background: #1a73e8; border-radius: 2px; transition: width 0.3s; }
.progress-text { text-align: right; font-size: 12px; color: #999; margin-top: 4px; }

/* Question card */
.q-card { background: #fff; margin: 12px 12px; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 8px rgba(0,0,0,0.04); }
.q-header { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: #fafbfc; border-bottom: 1px solid #f0f0f0; }
.q-index { font-size: 12px; color: #999; }
.q-type { font-size: 11px; padding: 2px 8px; border-radius: 4px; }
.tag-single { background: #e8f5e9; color: #2e7d32; }
.tag-multi { background: #e3f2fd; color: #1565c0; }
.tag-judge { background: #fff3e0; color: #e65100; }
.q-stem { padding: 16px; font-size: 16px; line-height: 1.7; color: #222; }

/* Options */
.q-options { padding: 0 16px 16px; display: flex; flex-direction: column; gap: 10px; }
.option { display: flex; align-items: center; padding: 12px 12px; border: 1.5px solid #e8e8e8; border-radius: 10px; cursor: pointer; transition: all 0.15s; }
.option:active { transform: scale(0.98); }
.option-key { width: 28px; height: 28px; border-radius: 50%; background: #f5f5f5; color: #666; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 600; margin-right: 12px; flex-shrink: 0; }
.option-text { flex: 1; font-size: 15px; color: #333; }
.option-icon { font-size: 16px; margin-left: 8px; flex-shrink: 0; }
.option.selected { border-color: #1a73e8; background: #f5f8ff; }
.option.selected .option-key { background: #1a73e8; color: #fff; }
.option.correct { border-color: #4caf50; background: #f1f8e9; }
.option.correct .option-key { background: #4caf50; color: #fff; }
.option.wrong { border-color: #f44336; background: #fef2f2; }
.option.wrong .option-key { background: #f44336; color: #fff; }

/* Judge buttons */
.q-judge { padding: 0 16px 16px; display: flex; gap: 12px; }
.judge-btn { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 20px; border: 1.5px solid #e8e8e8; border-radius: 10px; cursor: pointer; transition: all 0.15s; }
.judge-btn:active { transform: scale(0.96); }
.judge-btn.selected { border-color: #1a73e8; background: #f5f8ff; }
.judge-btn.correct { border-color: #4caf50; background: #f1f8e9; }
.judge-icon { font-size: 28px; margin-bottom: 6px; }
.judge-icon-true { color: #4caf50; }
.judge-icon-false { color: #f44336; }
.judge-label { font-size: 14px; color: #333; }

/* Explanation */
.q-explanation { margin: 0 16px 16px; padding: 14px; background: #fafbfc; border-radius: 8px; }
.exp-title { font-size: 13px; font-weight: 600; margin-bottom: 6px; color: #555; }
.exp-text { font-size: 14px; color: #666; line-height: 1.6; }

/* Action buttons */
.actions { display: flex; gap: 8px; padding: 16px 12px; justify-content: center; }
.btn { flex: 1; padding: 12px 0; border-radius: 10px; font-size: 15px; text-align: center; cursor: pointer; border: none; transition: opacity 0.15s; }
.btn:active { opacity: 0.8; }
.btn-primary { background: #1a73e8; color: #fff; }
.btn-secondary { background: #f0f0f0; color: #666; }
.btn:disabled { background: #ddd; color: #999; cursor: not-allowed; }

/* Result screen */
.result { text-align: center; padding: 40px 24px; }
.result-circle { width: 120px; height: 120px; border-radius: 50%; margin: 0 auto; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 4px solid; }
.result-circle.pass { border-color: #4caf50; color: #4caf50; }
.result-circle.fail { border-color: #f44336; color: #f44336; }
.result-score { font-size: 36px; font-weight: 700; }
.result-unit { font-size: 14px; }
.result-label { font-size: 18px; margin-top: 12px; font-weight: 600; }
.result-stats { display: flex; margin: 24px 16px; }
.stat-item { flex: 1; text-align: center; }
.stat-num { font-size: 28px; font-weight: 700; }
.stat-label { font-size: 12px; color: #999; margin-top: 4px; }
.stat-correct { color: #4caf50; }
.stat-wrong { color: #f44336; }
.stat-total { color: #333; }

/* Watermark */
.watermark { text-align: center; padding: 24px; font-size: 12px; color: #bbb; }
.watermark a { color: #1a73e8; text-decoration: none; }

/* Scroll mode */
.scroll-mode .q-card { margin-bottom: 16px; }
`;
}

function getQuizJS() {
  return `
(function() {
  const questions = window.__QUIZ_DATA__;
  const quizName = window.__QUIZ_NAME__;
  let mode = 'sequence'; // sequence | random | scroll | exam
  let currentIndex = 0;
  let answers = {};
  let showAnswer = false;

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  let displayQuestions = [...questions];

  function render() {
    const app = document.getElementById('app');
    if (mode === 'scroll') {
      renderScrollMode(app);
    } else if (mode === 'result') {
      renderResult(app);
    } else {
      renderSingleMode(app);
    }
  }

  function renderSingleMode(app) {
    const q = displayQuestions[currentIndex];
    if (!q) { app.innerHTML = '<div class="app"><div class="result"><p>题库为空</p></div></div>'; return; }
    const progress = ((currentIndex) / displayQuestions.length * 100).toFixed(0);
    const userAnswer = answers[q.id];
    const selectedClass = (val) => {
      if (!showAnswer) return userAnswer === val ? 'selected' : '';
      const isCorrectAns = Array.isArray(q.answer) ? q.answer.includes(val) : q.answer === val;
      const isUserSel = Array.isArray(userAnswer) ? (userAnswer || []).includes(val) : userAnswer === val;
      if (isCorrectAns) return 'correct';
      if (isUserSel && !isCorrectAns) return 'wrong';
      return '';
    };

    let optionsHtml = '';
    if (q.type === 'judge') {
      optionsHtml = '<div class="q-judge">' +
        '<div class="judge-btn' + (userAnswer === true ? ' selected' : '') + (showAnswer && q.answer === true ? ' correct' : '') + '" onclick="window.__selectJudge(true)">' +
          '<div class="judge-icon judge-icon-true">\u2713</div><div class="judge-label">\u6B63\u786E</div></div>' +
        '<div class="judge-btn' + (userAnswer === false ? ' selected' : '') + (showAnswer && q.answer === false ? ' correct' : '') + '" onclick="window.__selectJudge(false)">' +
          '<div class="judge-icon judge-icon-false">\u2717</div><div class="judge-label">\u9519\u8BEF</div></div></div>';
    } else {
      optionsHtml = '<div class="q-options">' + (q.options || []).map(o =>
        '<div class="option ' + selectedClass(o.key) + '" onclick="window.__selectOption(\'' + o.key + '\', \'' + q.type + '\')">' +
          '<div class="option-key">' + o.key + '</div>' +
          '<div class="option-text">' + o.text + '</div>' +
          (showAnswer ? '<div class="option-icon">' + (Array.isArray(q.answer) ? (q.answer.includes(o.key) ? '\u2713' : (userAnswer || []).includes(o.key) ? '\u2717' : '') : (q.answer === o.key ? '\u2713' : userAnswer === o.key ? '\u2717' : '')) + '</div>' : '') +
        '</div>'
      ).join('') + '</div>';
    }

    let explanationHtml = '';
    if (showAnswer) {
      explanationHtml = '<div class="q-explanation"><div class="exp-title">\uD83D\uDCD6 \u89E3\u6790</div><div class="exp-text">' + (q.explanation || '\u6682\u65E0\u8BE6\u7EC6\u89E3\u6790') + '</div></div>';
    }

    let actionsHtml = '';
    if (!showAnswer) {
      actionsHtml = '<div class="actions">' +
        (currentIndex > 0 ? '<button class="btn btn-secondary" onclick="window.__prevQuestion()">\u4E0A\u4E00\u9898</button>' : '') +
        '<button class="btn btn-primary" ' + (userAnswer === undefined ? 'disabled' : '') + ' onclick="window.__checkAnswer()">\u63D0\u4EA4\u7B54\u6848</button></div>';
    } else {
      actionsHtml = '<div class="actions">' +
        (currentIndex > 0 ? '<button class="btn btn-secondary" onclick="window.__prevQuestion()">\u4E0A\u4E00\u9898</button>' : '') +
        '<button class="btn btn-primary" onclick="window.__nextQuestion()">' + (currentIndex < displayQuestions.length - 1 ? '\u4E0B\u4E00\u9898' : '\u5B8C\u6210\u7EC3\u4E60') + '</button></div>';
    }

    const typeLabels = { single: '\u5355\u9009', multi: '\u591A\u9009', judge: '\u5224\u65AD' };

    app.innerHTML = '<div class="app">' +
      '<div class="nav"><div class="nav-back" onclick="window.__goBack()">\u2190</div><div class="nav-title">' + quizName + '</div><div class="nav-action" onclick="window.__switchMode()">\u5207\u6362</div></div>' +
      '<div class="progress-wrap"><div class="progress-bar"><div class="progress-fill" style="width:' + progress + '%"></div></div><div class="progress-text">' + (currentIndex + 1) + ' / ' + displayQuestions.length + '</div></div>' +
      '<div class="q-card"><div class="q-header"><div class="q-index">\u7B2C' + (currentIndex + 1) + '\u9898</div><div class="q-type tag-' + q.type + '">' + typeLabels[q.type] + '</div></div><div class="q-stem">' + q.stem + '</div>' + optionsHtml + explanationHtml + '</div>' +
      actionsHtml +
      '<div class="watermark">\u7531 <a href="#">\u5237\u9898Pro</a> \u751F\u6210</div>' +
      '</div>';
  }

  function renderScrollMode(app) {
    const typeLabels = { single: '\u5355\u9009', multi: '\u591A\u9009', judge: '\u5224\u65AD' };
    let html = '<div class="app scroll-mode">' +
      '<div class="nav"><div class="nav-back" onclick="window.__goBack()">\u2190</div><div class="nav-title">' + quizName + '</div><div class="nav-action" onclick="window.__switchMode()">\u5207\u6362</div></div>';

    displayQuestions.forEach((q, i) => {
      const userAnswer = answers[q.id];
      let optionsHtml = '';
      if (q.type === 'judge') {
        optionsHtml = '<div class="q-judge">' +
          '<div class="judge-btn' + (userAnswer === true ? ' selected' : '') + (q.answer === true ? ' correct' : '') + '" onclick="window.__scrollSelect(' + i + ', true)"><div class="judge-icon judge-icon-true">\u2713</div><div class="judge-label">\u6B63\u786E</div></div>' +
          '<div class="judge-btn' + (userAnswer === false ? ' selected' : '') + (q.answer === false ? ' correct' : '') + '" onclick="window.__scrollSelect(' + i + ', false)"><div class="judge-icon judge-icon-false">\u2717</div><div class="judge-label">\u9519\u8BEF</div></div></div>';
      } else {
        optionsHtml = '<div class="q-options">' + (q.options || []).map(o => {
          const isCorrectAns = Array.isArray(q.answer) ? q.answer.includes(o.key) : q.answer === o.key;
          const isUserSel = Array.isArray(userAnswer) ? (userAnswer || []).includes(o.key) : userAnswer === o.key;
          return '<div class="option' + (isUserSel ? ' selected' : '') + (isCorrectAns ? ' correct' : '') + (isUserSel && !isCorrectAns ? ' wrong' : '') + '" onclick="window.__scrollSelectOption(' + i + ', \'' + o.key + '\', \'' + q.type + '\')"><div class="option-key">' + o.key + '</div><div class="option-text">' + o.text + '</div></div>';
        }).join('') + '</div>';
      }
      html += '<div class="q-card"><div class="q-header"><div class="q-index">\u7B2C' + (i + 1) + '\u9898</div><div class="q-type tag-' + q.type + '">' + typeLabels[q.type] + '</div></div><div class="q-stem">' + q.stem + '</div>' + optionsHtml + '</div>';
    });

    html += '<div class="actions"><button class="btn btn-primary" onclick="window.__submitScroll()">\u63D0\u4EA4\u5168\u90E8</button></div><div class="watermark">\u7531 <a href="#">\u5237\u9898Pro</a> \u751F\u6210</div></div>';
    app.innerHTML = html;
  }

  function renderResult(app) {
    const correct = Object.keys(answers).filter(id => {
      const q = questions.find(q => q.id === id);
      if (!q) return false;
      const ua = answers[id];
      if (ua === undefined) return false;
      if (q.type === 'judge') return ua === q.answer;
      if (Array.isArray(q.answer)) return JSON.stringify((ua||[]).sort()) === JSON.stringify(q.answer.sort());
      return ua === q.answer;
    }).length;
    const total = Object.keys(answers).length;
    const rate = total > 0 ? Math.round(correct / total * 100) : 0;
    const pass = rate >= 60;

    app.innerHTML = '<div class="app"><div class="result">' +
      '<div class="result-circle ' + (pass ? 'pass' : 'fail') + '"><div class="result-score">' + rate + '</div><div class="result-unit">\u5206</div></div>' +
      '<div class="result-label">' + (pass ? '\u606D\u559C\u901A\u8FC7!' : '\u7EE7\u7EED\u52A0\u6CB9!') + '</div>' +
      '<div class="result-stats"><div class="stat-item"><div class="stat-num stat-correct">' + correct + '</div><div class="stat-label">\u6B63\u786E</div></div><div class="stat-item"><div class="stat-num stat-wrong">' + (total - correct) + '</div><div class="stat-label">\u9519\u8BEF</div></div><div class="stat-item"><div class="stat-num stat-total">' + total + '</div><div class="stat-label">\u603B\u8BA1</div></div></div>' +
      '<div class="actions"><button class="btn btn-primary" onclick="window.__retry()">\u91CD\u65B0\u7EC3\u4E60</button></div>' +
      '<div class="watermark">\u7531 <a href="#">\u5237\u9898Pro</a> \u751F\u6210</div></div></div>';
  }

  // Global functions
  window.__selectOption = function(key, type) {
    if (showAnswer) return;
    if (type === 'multi') {
      let arr = answers[displayQuestions[currentIndex].id] || [];
      if (arr.includes(key)) arr = arr.filter(k => k !== key);
      else arr.push(key);
      answers[displayQuestions[currentIndex].id] = arr;
    } else {
      answers[displayQuestions[currentIndex].id] = key;
    }
    render();
  };

  window.__selectJudge = function(val) {
    if (showAnswer) return;
    answers[displayQuestions[currentIndex].id] = val;
    render();
  };

  window.__checkAnswer = function() {
    showAnswer = true;
    render();
  };

  window.__nextQuestion = function() {
    showAnswer = false;
    currentIndex++;
    if (currentIndex >= displayQuestions.length) {
      mode = 'result';
      currentIndex = 0;
    }
    render();
    window.scrollTo(0, 0);
  };

  window.__prevQuestion = function() {
    showAnswer = false;
    currentIndex--;
    render();
    window.scrollTo(0, 0);
  };

  window.__goBack = function() {
    if (mode === 'result') {
      mode = 'sequence';
      answers = {};
      showAnswer = false;
      currentIndex = 0;
      render();
    } else if (mode === 'scroll') {
      mode = 'sequence';
      answers = {};
      currentIndex = 0;
      render();
    }
  };

  window.__switchMode = function() {
    showAnswer = false;
    answers = {};
    currentIndex = 0;
    const modes = ['sequence', 'random', 'scroll'];
    const idx = modes.indexOf(mode);
    mode = modes[(idx + 1) % modes.length];
    if (mode === 'random') displayQuestions = shuffle(questions);
    else displayQuestions = [...questions];
    render();
  };

  window.__scrollSelectOption = function(i, key, type) {
    const q = displayQuestions[i];
    if (type === 'multi') {
      let arr = answers[q.id] || [];
      if (arr.includes(key)) arr = arr.filter(k => k !== key);
      else arr.push(key);
      answers[q.id] = arr;
    } else {
      answers[q.id] = key;
    }
    render();
  };

  window.__scrollSelect = function(i, val) {
    answers[displayQuestions[i].id] = val;
    render();
  };

  window.__submitScroll = function() {
    mode = 'result';
    render();
    window.scrollTo(0, 0);
  };

  window.__retry = function() {
    mode = 'sequence';
    displayQuestions = [...questions];
    answers = {};
    showAnswer = false;
    currentIndex = 0;
    render();
    window.scrollTo(0, 0);
  };

  if (mode === 'random') displayQuestions = shuffle(questions);
  render();
})();
`;
}

module.exports = { buildHtmlQuiz };
