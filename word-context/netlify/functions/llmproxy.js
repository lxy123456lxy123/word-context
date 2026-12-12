/* 线上 AI 中转：把浏览器请求转发给智谱/火山，避免跨域被拦截 */
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type'
};

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS },
  body: typeof body === 'string' ? body : JSON.stringify(body)
});

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: CORS, body: '' };
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method Not Allowed' });

  let payload;
  try {
    payload = JSON.parse(event.body || '{}');
  } catch {
    return json(400, { error: 'bad json' });
  }

  const { url, method = 'POST', headers = {}, body = null } = payload;
  if (typeof url !== 'string' || !url.startsWith('https://')) return json(400, { error: 'bad url' });

  /* Netlify 同步函数上限 60 秒，留出余量 */
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 55000);
  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body === null ? undefined : JSON.stringify(body),
      signal: ctrl.signal
    });
    const text = await res.text();
    return json(res.status, text);
  } catch (e) {
    return json(502, { error: String((e && e.message) || e) });
  } finally {
    clearTimeout(timer);
  }
};
