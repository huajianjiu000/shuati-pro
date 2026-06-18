/**
 * AI Question Generator
 * Uses OpenAI-compatible API to generate questions from text
 *
 * Question format:
 * {
 *   id: string,
 *   type: 'single' | 'multi' | 'judge',
 *   stem: string,       // Question stem
 *   options: [{key: 'A', text: '...'}], // Choices (not for judge)
 *   answer: string | string[], // Correct answer(s)
 *   explanation: string  // Solution explanation
 * }
 */

const AI_API_URL = process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions';
const AI_API_KEY = process.env.AI_API_KEY || '';
const AI_MODEL = process.env.AI_MODEL || 'gpt-4o-mini';

async function generateQuestions(text, options = {}) {
  const maxQuestions = options.maxQuestions || 0; // 0 = no limit
  const chunkSize = 3000; // Process text in chunks

  // Split text into manageable chunks
  const chunks = splitText(text, chunkSize);
  let allQuestions = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const questions = await generateFromChunk(chunk, i + 1, chunks.length);
    allQuestions = allQuestions.concat(questions);

    if (maxQuestions > 0 && allQuestions.length >= maxQuestions) {
      allQuestions = allQuestions.slice(0, maxQuestions);
      break;
    }
  }

  // Deduplicate similar questions
  return deduplicateQuestions(allQuestions);
}

function splitText(text, maxLen) {
  const paragraphs = text.split(/\n\n+/);
  const chunks = [];
  let current = '';

  for (const para of paragraphs) {
    if (current.length + para.length > maxLen && current.length > 0) {
      chunks.push(current.trim());
      current = para;
    } else {
      current += (current ? '\n\n' : '') + para;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

async function generateFromChunk(text, chunkNum, totalChunks) {
  if (!AI_API_KEY) {
    return generateLocalQuestions(text);
  }

  const systemPrompt = `你是一个资深的考试命题专家。你的任务是：阅读给定文本，穷尽所有知识点、重点、难点，生成覆盖全内容的题目。

要求：
1. 题型包含：单选题(single)、多选题(multi)、判断题(judge)，三种类型都要有，比例约为 5:3:2
2. 同一个知识点要从不同角度出多道题
3. 每个知识点的重点、难点都不能遗漏
4. 选项要有干扰性，不能太明显
5. 每道题都要有详细的解析(explanation)，解释为什么选这个答案
6. 单选题4个选项(A/B/C/D)，多选题4-5个选项，判断题只需stem和answer(true/false)
7. 尽可能多地出题，不要受数量限制

返回JSON数组格式：
[
  {
    "type": "single",
    "stem": "题目主干",
    "options": [{"key": "A", "text": "选项A"}, {"key": "B", "text": "选项B"}, {"key": "C", "text": "选项C"}, {"key": "D", "text": "选项D"}],
    "answer": "A",
    "explanation": "详细解析..."
  },
  {
    "type": "multi",
    "stem": "题目主干",
    "options": [{"key": "A", "text": "选项A"}, ...],
    "answer": ["A", "C"],
    "explanation": "详细解析..."
  },
  {
    "type": "judge",
    "stem": "题目主干（陈述句）",
    "answer": true,
    "explanation": "详细解析..."
  }
]`;

  const userPrompt = `请根据以下文本内容生成题目（这是第${chunkNum}/${totalChunks}段）：\n\n${text}`;

  try {
    const axios = require('axios');
    const response = await axios.post(AI_API_URL, {
      model: AI_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 4096
    }, {
      headers: {
        'Authorization': 'Bearer ' + AI_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    const content = response.data.choices[0].message.content;
    // Extract JSON from response
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const questions = JSON.parse(jsonMatch[0]);
      // Add IDs
      return questions.map((q, i) => ({
        id: 'q_' + chunkNum + '_' + i + '_' + Date.now(),
        type: q.type,
        stem: q.stem,
        options: q.options || [],
        answer: q.answer,
        explanation: q.explanation || ''
      }));
    }
    return [];
  } catch (err) {
    console.error('AI generation error, falling back to local:', err.message);
    return generateLocalQuestions(text);
  }
}

/**
 * Local heuristic question generation (no AI API key)
 * Parses text to extract key sentences and creates basic questions
 */
function generateLocalQuestions(text) {
  const questions = [];
  const sentences = text
    .replace(/([。！？；\n])/g, '$1|')
    .split('|')
    .map(s => s.trim())
    .filter(s => s.length > 15 && s.length < 300);

  let idCounter = 0;

  // Generate true/false from declarative sentences
  const judgeSentences = sentences.filter(s =>
    !s.endsWith('？') && !s.endsWith('?') && s.includes('是')
  );
  const judgeCount = Math.min(Math.floor(sentences.length * 0.2), judgeSentences.length);

  for (let i = 0; i < judgeCount; i++) {
    const s = judgeSentences[i];
    const isTrue = Math.random() > 0.4;
    let stem, answer;
    if (isTrue) {
      stem = s;
      answer = true;
    } else {
      // Negate the sentence slightly
      stem = s.replace(/是/g, '不是').replace(/有/g, '没有').replace(/可以/g, '不可以');
      if (stem === s) stem = '以下说法是否正确：' + s;
      answer = false;
    }
    questions.push({
      id: 'local_q_' + (idCounter++),
      type: 'judge',
      stem,
      options: [],
      answer,
      explanation: isTrue ? '该表述与原文一致，正确。' : '该表述与原文不符，错误。'
    });
  }

  // Generate single-choice from sentences with key terms
  const singleSentences = sentences.slice(judgeCount);
  const singleCount = Math.min(Math.floor(sentences.length * 0.4), singleSentences.length);

  for (let i = 0; i < singleCount; i++) {
    const s = singleSentences[i];
    if (s.length < 20) continue;

    // Extract key phrase and create question
    const words = s.split(/[，。、；：\s]+/);
    if (words.length < 4) continue;

    const keyIndex = Math.floor(words.length / 2);
    const correctAnswer = words[keyIndex];

    // Create options with similar-sounding distractors
    const options = [
      { key: 'A', text: correctAnswer },
      { key: 'B', text: generateDistractor(correctAnswer, words) },
      { key: 'C', text: generateDistractor(correctAnswer, words) },
      { key: 'D', text: generateDistractor(correctAnswer, words) }
    ];

    const stem = s.replace(correctAnswer, '______');
    if (stem === s) continue;

    questions.push({
      id: 'local_q_' + (idCounter++),
      type: 'single',
      stem: '请选择填入横线处的正确内容：' + stem,
      options,
      answer: 'A',
      explanation: '原文内容为："' + s + '"，因此正确答案是 ' + correctAnswer + '。'
    });
  }

  // Generate multi-choice from paragraphs with lists
  const paragraphs = text.split(/\n+/).filter(p => p.trim().length > 30);
  const multiCount = Math.min(Math.floor(sentences.length * 0.15), 5);

  for (let i = 0; i < multiCount; i++) {
    const para = paragraphs[i % paragraphs.length];
    const items = para.split(/[；;]/).filter(item => item.trim().length > 5);

    if (items.length >= 4) {
      const correctItems = items.slice(0, Math.min(3, items.length));
      const allItems = [...correctItems];
      // Add a distractor
      allItems.push('以上都不是');
      const correctKeys = ['A', 'B', 'C'];

      questions.push({
        id: 'local_q_' + (idCounter++),
        type: 'multi',
        stem: '根据原文内容，以下哪些说法是正确的？（多选）',
        options: allItems.map((item, idx) => ({
          key: String.fromCharCode(65 + idx),
          text: item.trim()
        })),
        answer: correctKeys.slice(0, correctItems.length),
        explanation: '原文中明确提及以上几个要点，因此均为正确选项。'
      });
    }
  }

  return questions;
}

function generateDistractor(correct, words) {
  const distractors = words.filter(w => w.length > 1 && w !== correct);
  if (distractors.length > 0) {
    return distractors[Math.floor(Math.random() * distractors.length)];
  }
  return '其他选项';
}

function deduplicateQuestions(questions) {
  const seen = new Set();
  return questions.filter(q => {
    const key = q.stem.slice(0, 50);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

module.exports = { generateQuestions };
