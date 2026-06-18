const fs = require('fs');
const path = require('path');

/**
 * Parse uploaded document to plain text
 * Supports: .txt, .docx, .pdf, .png/.jpg (OCR stub)
 */
async function parseDocument(filePath, fileName) {
  const ext = path.extname(fileName).toLowerCase();

  switch (ext) {
    case '.txt':
      return parseTxt(filePath);
    case '.docx':
      return parseDocx(filePath);
    case '.pdf':
      return parsePdf(filePath);
    case '.png':
    case '.jpg':
    case '.jpeg':
      return parseImage(filePath);
    default:
      throw new Error('不支持的文件格式：' + ext);
  }
}

function parseTxt(filePath) {
  // Try UTF-8 first, fallback to GBK
  let text = fs.readFileSync(filePath, 'utf8');
  if (text.includes('')) {
    const iconv = require('iconv-lite');
    const buf = fs.readFileSync(filePath);
    text = iconv.decode(buf, 'gbk');
  }
  return text;
}

async function parseDocx(filePath) {
  try {
    const mammoth = require('mammoth');
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  } catch (err) {
    // Fallback: try to read as zip and extract document.xml
    throw new Error('DOCX解析失败：' + err.message);
  }
}

async function parsePdf(filePath) {
  try {
    const pdfParse = require('pdf-parse');
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  } catch (err) {
    throw new Error('PDF解析失败：' + err.message);
  }
}

async function parseImage(filePath) {
  // OCR would require a service like Baidu OCR or Tencent OCR
  // Stub: return placeholder indicating OCR is needed
  throw new Error('图片OCR功能需要配置OCR服务（百度OCR/腾讯OCR），请在后台配置API密钥');
}

module.exports = { parseDocument };
