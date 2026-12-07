// Rabbit Tarot — Tử Vi API (Cloudflare Worker).
//
//   POST /orders                    tạo đơn luận giải, trả mã QR chuyển khoản
//   GET  /orders/:id?k=TOKEN        trạng thái đơn (và bài luận giải khi đã xong)
//   POST /orders/:id/write?k=TOKEN  viết bài luận giải (chỉ khi đã thanh toán)
//   POST /sepay                     webhook SePay báo tiền vào tài khoản
//   POST /admin/orders/:id/paid     đánh dấu đã thanh toán bằng tay (header X-Admin-Key)
//
// Secrets: ANTHROPIC_API_KEY, SEPAY_API_KEY, ADMIN_KEY.  KV: ORDERS.  Vars: see wrangler.toml.

import Anthropic from '@anthropic-ai/sdk';
import TuVi from '../../tu-vi/assets/tu-vi-engine.js';
import {SYSTEM_PROMPT, OUTPUT_SCHEMA} from './prompt.js';

const ORDER_TTL = 60 * 60 * 24 * 365;          // giữ đơn và bài luận giải 1 năm
const WRITE_LOCK_MS = 6 * 60 * 1000;           // một lượt viết bị coi là treo sau 6 phút
const ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const cors = corsHeaders(req, env);
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors});
    try {
      const res = await route(req, env, ctx, url);
      for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
      return res;
    } catch (err) {
      if (err instanceof HttpError) return json({error: err.message}, err.status, cors);
      console.error(err);
      return json({error: 'Lỗi máy chủ, bạn thử lại sau ít phút.'}, 500, cors);
    }
  },
};

async function route(req, env, ctx, url) {
  const p = url.pathname.replace(/\/+$/, '');
  let m;
  if (req.method === 'GET' && p === '') return json({ok: true, price: price(env)});
  if (req.method === 'POST' && p === '/orders') return createOrder(req, env);
  if (req.method === 'GET' && (m = p.match(/^\/orders\/([A-Z0-9]+)$/))) return getOrder(env, m[1], url.searchParams.get('k'));
  if (req.method === 'POST' && (m = p.match(/^\/orders\/([A-Z0-9]+)\/write$/))) return writeOrder(env, m[1], url.searchParams.get('k'));
  if (req.method === 'POST' && p === '/sepay') return sepayWebhook(req, env);
  if (req.method === 'POST' && (m = p.match(/^\/admin\/orders\/([A-Z0-9]+)\/paid$/))) return adminMarkPaid(req, env, m[1]);
  throw new HttpError(404, 'Không tìm thấy.');
}

/* ---------------- orders ---------------- */

async function createOrder(req, env) {
  await rateLimit(env, 'ip:' + (req.headers.get('cf-connecting-ip') || 'x'), 20, 3600);
  const body = await req.json().catch(() => null);
  const input = cleanInput(body && body.input);
  let chart;
  try { chart = TuVi.lapLaSo(input); } catch (e) { throw new HttpError(400, e.message); }

  const id = (env.MEMO_PREFIX || 'RT') + randomId(6);
  const token = randomHex(16);
  const order = {
    id, tokenHash: await sha256(token), input, status: 'pending', amount: price(env), paid: 0,
    txIds: [], createdAt: Date.now(),
  };
  await putOrder(env, order);
  return json({
    id, token, amount: order.amount, memo: id,
    bank: {name: env.BANK_NAME, account: env.BANK_ACCOUNT, holder: env.BANK_HOLDER},
    qr: qrUrl(env, order.amount, id),
    chartLabel: chart.label,
  }, 201);
}

async function getOrder(env, id, token) {
  const order = await authOrder(env, id, token);
  return json(publicOrder(order));
}

async function writeOrder(env, id, token) {
  const order = await authOrder(env, id, token);
  if (order.status === 'ready') return json(publicOrder(order));
  if (order.status === 'pending') throw new HttpError(402, 'Đơn này chưa được thanh toán.');
  if (order.status === 'writing' && Date.now() - order.writingSince < WRITE_LOCK_MS) return json(publicOrder(order), 202);

  order.status = 'writing';
  order.writingSince = Date.now();
  order.attempts = (order.attempts || 0) + 1;
  await putOrder(env, order);
  try {
    order.reading = await generateReading(env, order.input);
    order.status = 'ready';
    order.readyAt = Date.now();
    delete order.error;
  } catch (err) {
    console.error('generate', id, err);
    order.status = 'failed';
    order.error = err instanceof ReadingError ? err.message : 'Chưa viết được bài luận giải.';
  }
  await putOrder(env, order);
  return json(publicOrder(order), order.status === 'ready' ? 200 : 502);
}

function publicOrder(o) {
  const out = {id: o.id, status: o.status, amount: o.amount, paid: o.paid};
  if (o.status === 'ready') out.reading = o.reading;
  if (o.status === 'failed') out.error = o.error;
  return out;
}

/* ---------------- payment ---------------- */

async function sepayWebhook(req, env) {
  if (!env.SEPAY_API_KEY || req.headers.get('authorization') !== `Apikey ${env.SEPAY_API_KEY}`) {
    return json({success: false}, 401);
  }
  const tx = await req.json().catch(() => null);
  // SePay counts a delivery as done only on 200 + {"success": true}
  const ok = () => json({success: true});
  if (!tx || tx.transferType !== 'in' || !tx.id) return ok();

  const seenKey = 'tx:' + tx.id;
  if (await env.ORDERS.get(seenKey)) return ok();

  const prefix = env.MEMO_PREFIX || 'RT';
  const re = new RegExp(prefix + '[' + ID_CHARS + ']{6}');
  const text = [tx.code, tx.content, tx.description].filter(Boolean).join(' ').toUpperCase().replace(/[\s.\-_]/g, ' ');
  const found = (text.match(re) || text.replace(/ /g, '').match(re) || [])[0];
  if (!found) { await env.ORDERS.put(seenKey, 'nomatch', {expirationTtl: ORDER_TTL}); return ok(); }

  const order = await getOrderRaw(env, found);
  if (!order) { await env.ORDERS.put(seenKey, 'noorder', {expirationTtl: ORDER_TTL}); return ok(); }

  order.paid += Number(tx.transferAmount) || 0;
  order.txIds.push(tx.id);
  if (order.status === 'pending' && order.paid >= order.amount) { order.status = 'paid'; order.paidAt = Date.now(); }
  await putOrder(env, order);
  await env.ORDERS.put(seenKey, order.id, {expirationTtl: ORDER_TTL});
  return ok();
}

async function adminMarkPaid(req, env, id) {
  if (!env.ADMIN_KEY || req.headers.get('x-admin-key') !== env.ADMIN_KEY) throw new HttpError(401, 'Sai mã quản trị.');
  const order = await getOrderRaw(env, id);
  if (!order) throw new HttpError(404, 'Không có đơn này.');
  if (order.status === 'pending') { order.status = 'paid'; order.paidAt = Date.now(); order.paidByAdmin = true; }
  await putOrder(env, order);
  return json(publicOrder(order));
}

function qrUrl(env, amount, memo) {
  const q = new URLSearchParams({acc: env.BANK_ACCOUNT || '', bank: env.BANK_NAME || '', amount: String(amount), des: memo, template: 'compact'});
  return 'https://vietqr.app/img?' + q;     // SePay's VietQR image service
}

/* ---------------- reading ---------------- */

class ReadingError extends Error {}

async function generateReading(env, input) {
  const chart = TuVi.lapLaSo(input);
  const now = new Date(Date.now() + 7 * 3600 * 1000);               // giờ Việt Nam
  const namXem = TuVi.solarToLunar(now.getUTCDate(), now.getUTCMonth() + 1, now.getUTCFullYear())[2];
  const client = new Anthropic({apiKey: env.ANTHROPIC_API_KEY});

  const response = await client.beta.messages.create({
    model: env.MODEL || 'claude-opus-5-5',
    max_tokens: 20000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: [{type: 'text', text: SYSTEM_PROMPT, cache_control: {type: 'ephemeral'}}],
    output_config: {effort: env.EFFORT || 'medium', format: {type: 'json_schema', schema: OUTPUT_SCHEMA}},
    messages: [{role: 'user', content: `Hãy luận giải lá số sau.\n\n${TuVi.moTaLaSo(chart, namXem)}`}],
  });

  if (response.stop_reason === 'refusal') throw new ReadingError('Chưa viết được bài luận giải cho lá số này. Rabbit Tarot sẽ liên hệ để hỗ trợ.');
  if (response.stop_reason === 'max_tokens') throw new ReadingError('Bài luận giải bị cắt giữa chừng, bạn bấm thử lại nhé.');
  const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
  let data;
  try { data = JSON.parse(text); } catch { throw new ReadingError('Bài luận giải bị lỗi định dạng, bạn bấm thử lại nhé.'); }
  if (!data || !Array.isArray(data.topics) || !data.topics.length) throw new ReadingError('Bài luận giải trống, bạn bấm thử lại nhé.');
  return {summary: data.summary, topics: data.topics, namXem, model: response.model, createdAt: Date.now()};
}

/* ---------------- helpers ---------------- */

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

const price = env => Number(env.PRICE_VND || 50000);

function cleanInput(i) {
  if (!i || typeof i !== 'object') throw new HttpError(400, 'Thiếu thông tin ngày giờ sinh.');
  const n = v => Number.parseInt(v, 10);
  const out = {
    ngay: n(i.ngay), thang: n(i.thang), nam: n(i.nam), gio: n(i.gio),
    gioiTinh: i.gioiTinh === 'nam' ? 'nam' : 'nu',
    amLich: !!i.amLich, thangNhuan: !!i.thangNhuan,
    ten: String(i.ten || '').replace(/[<>]/g, '').trim().slice(0, 60),
    gioDongHo: /^\d{1,2}:\d{2}$/.test(i.gioDongHo || '') ? i.gioDongHo : '',
  };
  if ([out.ngay, out.thang, out.nam, out.gio].some(Number.isNaN)) throw new HttpError(400, 'Ngày giờ sinh không hợp lệ.');
  return out;
}

async function authOrder(env, id, token) {
  const order = await getOrderRaw(env, id);
  if (!order || !token || (await sha256(token)) !== order.tokenHash) throw new HttpError(404, 'Không tìm thấy đơn.');
  return order;
}

const getOrderRaw = (env, id) => env.ORDERS.get('order:' + id, 'json');
const putOrder = (env, o) => env.ORDERS.put('order:' + o.id, JSON.stringify(o), {expirationTtl: ORDER_TTL});

async function rateLimit(env, key, max, windowSec) {
  const k = 'rl:' + key + ':' + Math.floor(Date.now() / 1000 / windowSec);
  const n = Number(await env.ORDERS.get(k)) || 0;
  if (n >= max) throw new HttpError(429, 'Bạn tạo đơn hơi nhiều, thử lại sau ít phút.');
  await env.ORDERS.put(k, String(n + 1), {expirationTtl: Math.max(60, windowSec * 2)});
}

function randomId(len) {
  const b = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(b, x => ID_CHARS[x % ID_CHARS.length]).join('');
}
const randomHex = len => Array.from(crypto.getRandomValues(new Uint8Array(len)), x => x.toString(16).padStart(2, '0')).join('');
async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), x => x.toString(16).padStart(2, '0')).join('');
}

function corsHeaders(req, env) {
  const origin = req.headers.get('origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const h = {'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Vary': 'Origin'};
  if (allowed.includes(origin)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers}});
}
