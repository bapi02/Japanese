// 표지 시안 모음 PDF: cover/draft 의 사진에 표지 글자를 얹어 B5 한 쪽씩 → out/표지시안.pdf
// node cover-set-pdf.js
const fs = require('fs'); const path = require('path'); const cp = require('child_process');
const { chromium } = require('playwright');
const { coverHtml } = require('./compose-cover.js');
const ROOT = __dirname; const OUT = path.join(ROOT, 'out'); fs.mkdirSync(OUT, { recursive: true });
const uri = (f) => `data:image/${f.endsWith('.png') ? 'png' : 'jpeg'};base64,` + fs.readFileSync(path.join(ROOT, 'cover', f)).toString('base64');
const SET = (process.env.COVER_SET ? JSON.parse(process.env.COVER_SET) : [
  ['draft/v0_a.jpg', 'VOL. 0', '34 SHEETS'], ['draft/v0_b.jpg', 'VOL. 0', '34 SHEETS'], ['cover.jpg', 'VOL. 1', '20 SHEETS'],
  ['draft/v2.jpg', 'VOL. 2', '20 SHEETS'], ['draft/v3.jpg', 'VOL. 3', '21 SHEETS'], ['draft/v4.jpg', 'VOL. 4', '20 SHEETS'], ['draft/v4b.jpg', 'VOL. 4', '20 SHEETS']]);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage(); await pg.setViewportSize({ width: 688, height: 971 });
  const parts = [];
  for (let i = 0; i < SET.length; i++) {
    const [img, vol, theme] = SET[i];
    await pg.setContent(coverHtml(uri(img), { initials: '', sub: 'BaPi — NIHONGO WORKSHEET', theme, vol }), { waitUntil: 'load' });
    await pg.evaluate(() => document.fonts.ready);
    const f = path.join(OUT, `.cv${i}.pdf`); await pg.pdf({ path: f, width: '182mm', height: '257mm', printBackground: true, margin: { top: 0, bottom: 0, left: 0, right: 0 }, pageRanges: '1' }); parts.push(f);
  }
  await b.close();
  const out = path.join(OUT, process.env.COVER_OUT || '표지시안.pdf'); cp.execFileSync('pdfunite', [...parts, out]); parts.forEach((f) => fs.unlinkSync(f));
  console.log('done', out, SET.length, 'pages');
})();
