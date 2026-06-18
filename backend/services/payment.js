/**
 * WeChat Pay integration for mini-program
 * Documentation: https://pay.weixin.qq.com/wiki/doc/apiv3/
 *
 * This module handles:
 * 1. Creating prepay orders (JSAPI for mini-program)
 * 2. Verifying payment callbacks
 *
 * Required env vars:
 * - WECHAT_APPID: Mini-program AppID
 * - WECHAT_MCHID: Merchant ID
 * - WECHAT_API_KEY: API v2 key (for callback signature)
 * - WECHAT_API_V3_KEY: API v3 key
 * - WECHAT_SERIAL_NO: Certificate serial number
 * - WECHAT_PRIVATE_KEY_PATH: Path to merchant private key .pem
 */

const crypto = require('crypto');
const axios = require('axios');
const fs = require('fs');

const WECHAT_PAY_HOST = 'https://api.mch.weixin.qq.com';

/**
 * Create a WeChat JSAPI order and return payment parameters for wx.requestPayment
 */
async function createWechatOrder(orderId, totalAmount, description) {
  const appId = process.env.WECHAT_APPID;
  const mchId = process.env.WECHAT_MCHID;

  if (!appId || !mchId) {
    // Return mock data for development without real WeChat Pay keys
    return getMockPayParams(orderId, totalAmount);
  }

  const nonceStr = generateNonceStr();
  const prepayId = await createPrepayOrder({
    appId, mchId, orderId, totalAmount, description, nonceStr
  });

  const timeStamp = Math.floor(Date.now() / 1000).toString();
  const packageStr = 'prepay_id=' + prepayId;
  const paySign = generatePaySign(appId, timeStamp, nonceStr, packageStr);

  return { timeStamp, nonceStr, package: packageStr, paySign, signType: 'RSA' };
}

async function createPrepayOrder(params) {
  const url = WECHAT_PAY_HOST + '/v3/pay/transactions/jsapi';

  const body = {
    appid: params.appId,
    mchid: params.mchId,
    description: params.description,
    out_trade_no: params.orderId,
    notify_url: process.env.WECHAT_NOTIFY_URL || 'https://api.shuatipro.cn/api/pay/callback',
    amount: { total: params.totalAmount, currency: 'CNY' },
    payer: { openid: '' } // openid from mini-program login
  };

  const nonceStr = params.nonceStr;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const method = 'POST';
  const urlPath = '/v3/pay/transactions/jsapi';
  const signBody = method + '\n' + urlPath + '\n' + timestamp + '\n' + nonceStr + '\n' + JSON.stringify(body) + '\n';

  const signature = signWithRSA(signBody);

  const response = await axios.post(url, body, {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'WECHATPAY2-SHA256-RSA2048 mchid="' + params.mchId + '",nonce_str="' + nonceStr + '",signature="' + signature + '",timestamp="' + timestamp + '",serial_no="' + (process.env.WECHAT_SERIAL_NO || '') + '"'
    }
  });

  return response.data.prepay_id;
}

function generatePaySign(appId, timeStamp, nonceStr, packageStr) {
  const message = appId + '\n' + timeStamp + '\n' + nonceStr + '\n' + packageStr + '\n';
  return signWithRSA(message);
}

function signWithRSA(message) {
  try {
    const privateKey = fs.readFileSync(process.env.WECHAT_PRIVATE_KEY_PATH || './apiclient_key.pem', 'utf8');
    const sign = crypto.createSign('RSA-SHA256');
    sign.update(message);
    return sign.sign(privateKey, 'base64');
  } catch (err) {
    console.error('RSA sign error:', err.message);
    return '';
  }
}

async function verifyWechatPay(callbackData) {
  // Verify WeChat Pay callback signature
  // For API v3, verify the headers
  const timestamp = callbackData.headers?.['wechatpay-timestamp'];
  const nonce = callbackData.headers?.['wechatpay-nonce'];
  const signature = callbackData.headers?.['wechatpay-signature'];
  const body = callbackData.body || callbackData;

  if (!timestamp || !nonce || !signature) {
    // API v2 fallback
    return verifyWechatPayV2(callbackData);
  }

  const message = timestamp + '\n' + nonce + '\n' + JSON.stringify(body) + '\n';
  return verifyRSA(message, signature);
}

function verifyWechatPayV2(data) {
  const sign = data.sign;
  delete data.sign;
  const sorted = Object.keys(data).sort();
  let str = '';
  sorted.forEach(key => {
    if (data[key] !== undefined && data[key] !== '') {
      str += key + '=' + data[key] + '&';
    }
  });
  str += 'key=' + (process.env.WECHAT_API_KEY || '');
  const computed = crypto.createHash('md5').update(str).digest('hex').toUpperCase();
  return computed === sign;
}

function verifyRSA(message, signature) {
  try {
    const publicKey = fs.readFileSync(process.env.WECHAT_PUBLIC_KEY_PATH || './wechatpay_public.pem', 'utf8');
    const verify = crypto.createVerify('RSA-SHA256');
    verify.update(message);
    return verify.verify(publicKey, signature, 'base64');
  } catch (err) {
    console.error('RSA verify error:', err.message);
    return false;
  }
}

function generateNonceStr() {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * Mock payment params for development/testing without real WeChat credentials
 */
function getMockPayParams(orderId, totalAmount) {
  const timeStamp = Math.floor(Date.now() / 1000).toString();
  const nonceStr = generateNonceStr();
  const packageStr = 'prepay_id=mock_' + orderId;

  return {
    timeStamp,
    nonceStr,
    package: packageStr,
    paySign: 'MOCK_SIGN_FOR_DEV',
    signType: 'MD5',
    mock: true
  };
}

module.exports = { createWechatOrder, verifyWechatPay };
