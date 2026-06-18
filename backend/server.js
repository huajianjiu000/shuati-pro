const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/quizzes', express.static(path.join(__dirname, 'public', 'quizzes')));

// Multer setup for file upload
const storage = multer.diskStorage({
  destination: path.join(__dirname, 'uploads'),
  filename: (req, file, cb) => {
    cb(null, uuidv4() + path.extname(file.originalname));
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.txt', '.docx', '.pdf', '.png', '.jpg', '.jpeg'];
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, allowed.includes(ext));
  }
});

// Ensure directories exist
['uploads', 'public/quizzes'].forEach(dir => {
  const p = path.join(__dirname, dir);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

// In-memory storage (replace with DB in production)
const quizStore = new Map();
const userStore = new Map();
const orderStore = new Map();

// Import services
const { parseDocument } = require('./services/parser');
const { generateQuestions } = require('./services/generator');
const { buildHtmlQuiz } = require('./services/htmlBuilder');
const { createWechatOrder, verifyWechatPay } = require('./services/payment');

// ============ Web Page Routes ============

// Root - serve the web interface
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

// ============ API Routes ============

// Upload document and generate quiz
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: '请选择文件' });

    // Parse document to text
    const text = await parseDocument(req.file.path, req.file.originalname);
    if (!text || text.trim().length === 0) {
      return res.json({ success: false, message: '未能识别文档内容，请检查文件' });
    }

    // Generate questions
    const questions = await generateQuestions(text);
    if (!questions || questions.length === 0) {
      return res.json({ success: false, message: 'AI生成题目失败，请重试' });
    }

    // Build HTML quiz
    const quizId = uuidv4();
    const quizName = path.basename(req.file.originalname, path.extname(req.file.originalname));
    const htmlPath = await buildHtmlQuiz(quizId, quizName, questions);
    const shareUrl = `/quizzes/${quizId}.html`;

    const quiz = {
      id: quizId,
      name: quizName,
      questionCount: questions.length,
      questions,
      htmlPath,
      shareUrl,
      createTime: new Date().toISOString().slice(0, 10),
      free: true // First quiz is free
    };

    quizStore.set(quizId, quiz);

    res.json({
      success: true,
      data: {
        id: quiz.id,
        name: quiz.name,
        questionCount: quiz.questionCount,
        createTime: quiz.createTime,
        free: quiz.free,
        shareUrl: quiz.shareUrl,
        typeStats: getTypeStats(questions)
      }
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.json({ success: false, message: '处理失败：' + err.message });
  }
});

// Get quiz detail
app.get('/api/quiz/:id', (req, res) => {
  const quiz = quizStore.get(req.params.id);
  if (!quiz) return res.status(404).json({ success: false, message: '题库不存在' });
  res.json({
    success: true,
    data: {
      id: quiz.id, name: quiz.name, questionCount: quiz.questionCount,
      shareUrl: quiz.shareUrl, createTime: quiz.createTime, free: quiz.free,
      typeStats: getTypeStats(quiz.questions)
    }
  });
});

// Get quiz questions
app.get('/api/quiz/:id/questions', (req, res) => {
  const quiz = quizStore.get(req.params.id);
  if (!quiz) return res.status(404).json({ success: false, message: '题库不存在' });
  res.json({ success: true, data: quiz.questions });
});

// Check VIP status
app.get('/api/user/vip', (req, res) => {
  const token = req.headers.authorization;
  if (!token) return res.json({ success: true, data: { vip: false } });
  const user = userStore.get(token);
  res.json({ success: true, data: { vip: !!(user && user.vipUntil && user.vipUntil > Date.now()) } });
});

// Create payment order
app.post('/api/pay/order', async (req, res) => {
  try {
    const { quizId } = req.body;
    const orderId = uuidv4();
    const amount = quizId === 'vip_month' ? 1990 : quizId === 'vip_quarter' ? 3990 : quizId === 'vip_year' ? 9990 : 990;

    const payParams = await createWechatOrder(orderId, amount, '刷题Pro会员');
    orderStore.set(orderId, { quizId, amount, status: 'pending', createTime: Date.now() });

    res.json({ success: true, data: { orderId, ...payParams } });
  } catch (err) {
    console.error('Order error:', err);
    res.json({ success: false, message: '创建订单失败' });
  }
});

// WeChat pay callback
app.post('/api/pay/callback', async (req, res) => {
  try {
    const verified = await verifyWechatPay(req.body);
    if (verified) {
      const orderId = req.body.out_trade_no;
      const order = orderStore.get(orderId);
      if (order) {
        order.status = 'paid';
        // Activate VIP
        const planDuration = { vip_month: 30, vip_quarter: 90, vip_year: 365 };
        const days = planDuration[order.quizId] || 30;
        const token = req.body.attach || 'default';
        userStore.set(token, { vipUntil: Date.now() + days * 86400000 });
      }
      res.json({ code: 'SUCCESS', message: 'OK' });
    } else {
      res.json({ code: 'FAIL', message: '签名验证失败' });
    }
  } catch (err) {
    res.json({ code: 'FAIL', message: err.message });
  }
});

function getTypeStats(questions) {
  const single = questions.filter(q => q.type === 'single').length;
  const multi = questions.filter(q => q.type === 'multi').length;
  const judge = questions.filter(q => q.type === 'judge').length;
  return [
    single > 0 ? '单选×' + single : null,
    multi > 0 ? '多选×' + multi : null,
    judge > 0 ? '判断×' + judge : null
  ].filter(Boolean);
}

app.listen(PORT, () => {
  console.log('刷题Pro server running on port ' + PORT);
});

