// 0권 낱말 그림: 단원마다 6개를 한 장(3×2)에 그린 뒤 slice-pics.py 로 잘라 kana/img/<단원>_<n>.jpg 로 저장
// 사용법: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node kana/gen-pics.js [단원 ...]   (없으면 전부, 이미 있는 장은 건너뜀)
const fs = require('fs'); const path = require('path'); const cp = require('child_process');
const PICS = require('./pics.js');
const DIR = path.join(__dirname, 'img'); const SHEETS = path.join(DIR, 'sheets'); fs.mkdirSync(SHEETS, { recursive: true });
const STYLE = "Soft gentle watercolor illustration for a children's language workbook: muted pastel colors, light hand-drawn pencil outlines, airy, warm, simple shapes.";
const prompt = (list) => `${STYLE} One sheet with six separate small illustrations arranged in a strict grid of 3 columns and 2 rows on a plain pure white background. Each illustration is centered in its own cell, all about the same size, with wide empty white gaps between the cells. Nothing touches or crosses into a neighbouring cell or the edge of the image. No frames, no borders, no captions, no labels, no letters${list.some((d) => /the number/.test(d)) ? ' (the only writing allowed is the number asked for in one cell)' : ', no numbers'}. Top row from left to right: (1) ${list[0]}; (2) ${list[1]}; (3) ${list[2]}. Bottom row from left to right: (4) ${list[3]}; (5) ${list[4]}; (6) ${list[5]}.`;
async function gen(no) {
  const out = path.join(SHEETS, `${no}.png`);
  if (fs.existsSync(out) && !process.env.FORCE) { console.log(no, 'exists'); return; }
  const body = { model: 'gpt-image-2.6-sunburst', prompt: prompt(PICS[no]), size: '1536x1024', quality: 'medium', n: 1 };
  for (let attempt = 1; attempt <= 3; attempt++) {
    const r = await fetch('https://api.openai.com/v1/images/generations', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer proxy-injected' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { fs.writeFileSync(out, Buffer.from(j.data[0].b64_json, 'base64')); console.log(no, 'ok', JSON.stringify((j.usage && { in: j.usage.input_tokens, out: j.usage.output_tokens }) || {})); return; }
    console.error(no, 'attempt', attempt, r.status, JSON.stringify(j).slice(0, 200));
    await new Promise((res) => setTimeout(res, 3000 * attempt));
  }
}
(async () => {
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PICS);
  const queue = [...ids]; await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await gen(queue.shift()); }));
  console.log(cp.execFileSync('python3', [path.join(__dirname, 'slice-pics.py'), ...ids]).toString().trim());
})();
