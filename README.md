# 刷题Pro - 微信小程序

上传文字资料，AI 自动生成 HTML 格式刷题题库。

## 项目结构

```
小程序：生成HTML题库/
├── miniprogram/          # 微信小程序前端
│   ├── app.js / app.json / app.wxss
│   ├── pages/
│   │   ├── index/        # 首页 - 上传资料
│   │   ├── practice/     # 刷题 - 随机/顺序练习
│   │   ├── wrong/        # 错题集
│   │   ├── exam/         # 模拟试卷
│   │   ├── result/       # 练习结果
│   │   ├── preview/      # 题库预览
│   │   └── pay/          # VIP付费
│   ├── components/
│   │   └── question-card/ # 题目卡片组件
│   └── utils/
│       ├── api.js        # 后端API通信
│       └── storage.js    # 本地存储管理
├── backend/              # Node.js 后端服务
│   ├── server.js         # Express 服务入口
│   └── services/
│       ├── parser.js     # 文档解析 (txt/docx/pdf)
│       ├── generator.js  # AI 题目生成
│       ├── htmlBuilder.js # HTML 题库构建
│       └── payment.js    # 微信支付集成
└── .env.example          # 环境变量模板
```

## 快速开始

### 1. 后端部署

```bash
cd backend
npm install
cp ../.env.example .env
# 编辑 .env 填入 AI_API_KEY
npm run dev
```

### 2. 小程序配置

1. 下载 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 导入 `miniprogram/` 目录
3. 修改 `utils/api.js` 中的 `BASE_URL` 为你的后端地址
4. 在 `project.config.json` 中填入你的 AppID

### 3. AI 题目生成

后端默认集成了 OpenAI 兼容 API。在 `.env` 中配置你的 API Key：

```env
AI_API_URL=https://api.deepseek.com/v1/chat/completions
AI_API_KEY=sk-your-key
AI_MODEL=deepseek-chat
```

不使用 API 时，会自动切换到本地启发式题目生成模式。

## 功能说明

| 功能 | 免费用户 | VIP 用户 |
|------|---------|---------|
| 上传资料生成题库 | ✓ (首次免费) | ✓ 无限次 |
| 随机/顺序练习 | ✓ | ✓ |
| 错题集 | ✓ | ✓ |
| 模拟试卷 | ✓ | ✓ |
| HTML 题库预览 | ✓ | ✓ |
| 复制分享链接 | ✗ | ✓ |
| 下载 HTML 题库 | ✗ | ✓ |
| 无水印输出 | ✗ | ✓ |

## 收费机制

- 月度会员：¥19.9/月
- 季度会员：¥39.9/季（省33%）
- 年度会员：¥99.9/年（省58%）

首次生成题库免费，后续生成和分享功能需要 VIP。

## HTML 题库

生成的 HTML 题库文件是单文件离线应用，可在电脑和手机上直接打开使用，无需服务器。样式参考磨题帮 APP，简洁清晰。

## 技术栈

- **前端**：微信小程序原生框架 (WXML / WXSS / JS)
- **后端**：Node.js + Express
- **文档解析**：mammoth (docx) / pdf-parse (pdf)
- **AI 生成**：OpenAI 兼容 API
- **支付**：微信支付 JSAPI
