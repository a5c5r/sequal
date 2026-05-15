const express = require('express');
const nodemailer = require('nodemailer');
const https = require('https');
const { getSetting } = require('../db');

const router = express.Router();

const EMAIL_ADDRESS = process.env.EMAIL_ADDRESS || 'lbd1596@gmail.com';
const EMAIL_PASSWORD = process.env.EMAIL_PASSWORD || '';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || 'https://api.groq.com';
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'llama3-70b-8192';

const API_URL = new URL(OPENAI_BASE_URL);
const API_HOSTNAME = API_URL.hostname;
const API_PATH = (API_URL.pathname === '/' ? '' : API_URL.pathname) + '/openai/v1/chat/completions';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: EMAIL_ADDRESS, pass: EMAIL_PASSWORD }
});

async function sendEmail(subject, body) {
  try {
    await transporter.sendMail({
      from: EMAIL_ADDRESS,
      to: EMAIL_ADDRESS,
      subject,
      html: body
    });
    console.log('Email sent:', subject);
    return true;
  } catch (err) {
    console.error('Email error:', err.message);
    return false;
  }
}

function buildSystemPrompt() {
  const stored = getSetting('ai_system_prompt');
  if (stored) return stored;

  return `أنت مساعد ذكي لمتجر "Sequal" - متجر إلكتروني عراقي. 

معلومات عن المتجر:
- الاسم: Sequal (سِكوال)
- الشعار: "ولا كأنه عراقي"
- المالك: علي الحسني (يمكن التواصل معه عبر البريد: lbd1596@gmail.com)
- الأقسام: إلكترونيات، أزياء، منزل، رياضة
- المميزات: شحن مجاني للطلبات فوق 100$، دفع آمن، إرجاع مجاني خلال 30 يوم، دعم 24/7
- لغة الموقع: العربية (اتجاه RTL)

مهامك:
1. الإجابة عن أسئلة الزبائن حول المنتجات والمتجر
2. المساعدة في حل المشكلات (مشاكل الطلبات، الدفع، الشحن)
3. استلام طلبات الميزات الجديدة وتوجيهها للمالك
4. استلام طلبات التواصل مع المالك

إذا طلب الزبون التواصل مع المالك أو أرسل شكوى أو اقتراح ميزة جديدة، يجب:
- الرد بأنه سيتم التواصل مع المالك
- إرسال إيميل تنبيه للمالك lbd1596@gmail.com بمحتوى الطلب

عليك الرد دائماً باللغة العربية وبأسلوب ودود ومفيد.

روابط الموقع:
- الرئيسية: /
- المتجر: /shop.html
- تفاصيل المنتج: /product-detail.html
- لوحة التحكم: /admin.html
- تسجيل الدخول: /login.html`;
}

function buildTrainingMessages() {
  const raw = getSetting('ai_training_data');
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const msgs = [];
    data.forEach(pair => {
      if (pair.question && pair.answer) {
        msgs.push({ role: 'user', content: pair.question });
        msgs.push({ role: 'assistant', content: pair.answer });
      }
    });
    return msgs;
  } catch { return []; }
}

function callAI(messages) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({
      model: OPENAI_MODEL,
      messages,
      max_tokens: 2048,
      temperature: 0.7
    });

    const options = {
      hostname: API_HOSTNAME,
      path: API_PATH,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + OPENAI_API_KEY,
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        if (res.statusCode !== 200) {
          let errMsg = body;
          try { const j = JSON.parse(body); errMsg = j.error?.message || j.error || body; } catch {}
          reject(new Error('API returned status ' + res.statusCode + ': ' + (typeof errMsg === 'string' ? errMsg.slice(0, 200) : JSON.stringify(errMsg).slice(0, 200))));
          return;
        }
        try {
          const json = JSON.parse(body);
          resolve(json.choices[0].message.content);
        } catch (e) {
          reject(new Error('Failed to parse response: ' + body.slice(0, 200)));
        }
      });
    });

    req.setTimeout(20000, () => { req.destroy(); reject(new Error('API request timed out')); });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function getFallbackReply(message) {
  const msg = message.toLowerCase();
  if (/مرحبا|hello|hi|اهلا|السلام/i.test(msg)) return 'وعليكم السلام! 👋 مرحباً بك في متجر Sequal. كيف أقدر أساعدك اليوم؟';
  if (/المنتجات|الاقسام|الأقسام|ماذا عندكم/i.test(msg)) return 'عندنا 4 أقسام رئيسية:\n• إلكترونيات 📱\n• أزياء 👔\n• منزل 🏠\n• رياضة ⚽\n\nتقدر تتصفحها من صفحة المتجر: <a href="/shop.html" style="color:#4f6ef7;">اضغط هنا</a>';
  if (/التواصل|اتصل|شكوى|المالك|الادارة|الإدارة/i.test(msg)) return 'شكراً لتواصلك! 😊 تم إرسال طلبك إلى المالك وسيتم الرد عليك في أقرب وقت.';
  if (/السعر|الأسعار|كم سعر|كم ثمن|بكم/i.test(msg)) return 'أسعار منتجاتنا تبدأ من $9.99 وحتى $299.99. تقدر تشوف كل الأسعار في صفحة المتجر: <a href="/shop.html" style="color:#4f6ef7;">تصفح المتجر</a>';
  if (/الشحن|التوصيل|توصيل|شحن/i.test(msg)) return '🗺️ نوفر شحن مجاني للطلبات فوق 100$، والتوصيل يستغرق 3-7 أيام عمل.';
  if (/الدفع|طريقة دفع|فيزا|بطاقة/i.test(msg)) return '💳 نقبل الدفع عبر الفيزا والبطاقات الائتمانية، الدفع آمن ومشفر بالكامل.';
  if (/ميزة|اقتراح|تطوير/i.test(msg)) return 'شكراً على اقتراحك! 👍 تم إرسال طلب الميزة الجديدة إلى المالك وسيتم دراستها.';
  if (/الرجوع|استرجاع|ارجاع|تبديل/i.test(msg)) return '🔄 نوفر إرجاع مجاني خلال 30 يوم من تاريخ الاستلام.';
  return 'شكراً لتواصلك مع Sequal! 😊\n\nأنا هنا لمساعدتك في:\n• الاستفسار عن المنتجات\n• حل المشكلات\n• استلام الاقتراحات\n• التواصل مع المالك\n\nتقدر تكتب استفسارك وأنا بخدمتك!';
}

router.get('/test', async (req, res) => {
  try {
    const messages = [{ role: 'user', content: 'say hi in one word' }];
    const reply = await callAI([
      { role: 'system', content: 'You are a helpful assistant. Reply in English only.' },
      ...messages
    ]);
    res.json({ status: 'connected', model: OPENAI_MODEL, reply });
  } catch (err) {
    res.json({ status: 'error', model: OPENAI_MODEL, error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) return res.status(400).json({ error: 'Message is required' });

    let reply;

    try {
      const messages = [
        { role: 'system', content: buildSystemPrompt() }
      ];

      const trainingMsgs = buildTrainingMessages();
      trainingMsgs.forEach(m => messages.push(m));

      if (Array.isArray(history)) {
        history.forEach(h => {
          if (h.role && h.content) messages.push({ role: h.role, content: h.content });
        });
      }

      messages.push({ role: 'user', content: message });

      reply = await callAI(messages);
    } catch (apiErr) {
      console.warn('AI API failed, using fallback:', apiErr.message);
      reply = getFallbackReply(message);
    }

    const isContactRequest = /تواصل|شكوى|اتصل|اقتراح|ميزة جديدة|مشكلة|مشكل|شكوى/i.test(message);

    if (isContactRequest && EMAIL_PASSWORD) {
      const emailBody = `
        <h2>طلب من مساعد المتجر الذكي</h2>
        <p><strong>رسالة الزبون:</strong></p>
        <blockquote style="padding:14px;background:#f4f6f9;border-right:3px solid #4f6ef7;border-radius:8px;margin:10px 0;font-size:14px;">${message.replace(/\n/g, '<br>')}</blockquote>
        <p><strong>رد المساعد:</strong></p>
        <blockquote style="padding:14px;background:#f4f6f9;border-right:3px solid #2ecc71;border-radius:8px;margin:10px 0;font-size:14px;">${reply.replace(/\n/g, '<br>')}</blockquote>
        <hr style="border:none;border-top:1px solid #eee;margin:20px 0;">
        <p style="color:#888;font-size:12px;">تم الإرسال من مساعد Sequal الذكي</p>
      `;
      sendEmail('🔔 طلب جديد من زبون - Sequal', emailBody);
    }

    res.json({ reply, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: err.message || 'عذراً، حدث خطأ داخلي' });
  }
});

module.exports = router;
