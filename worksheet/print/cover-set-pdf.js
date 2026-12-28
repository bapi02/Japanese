// 표지 모음 PDF: 표지 사진에 글자를 얹어 B5 한 쪽씩 → out/표지시안.pdf (COVER_SET 으로 시안 비교도 가능)
// node cover-set-pdf.js
const fs = require('fs'); const path = require('path'); const cp = require('child_process');
const { chromium } = require('playwright');
const { coverHtml } = require('./compose-cover.js');
const ROOT = __dirname; const OUT = path.join(ROOT, 'out'); fs.mkdirSync(OUT, { recursive: true });
const uri = (f) => `data:image/${f.endsWith('.png') ? 'png' : 'jpeg'};base64,` + fs.readFileSync(path.join(ROOT, 'cover', f)).toString('base64');
const SET = (process.env.COVER_SET ? JSON.parse(process.env.COVER_SET) : [   // 기본: 확정한 표지 0~4권
  ['cover0.jpg', 'VOL. 0', '34 SHEETS'], ['cover.jpg', 'VOL. 1', '20 SHEETS'], ['cover2.jpg', 'VOL. 2', '20 SHEETS'], ['cover3.jpg', 'VOL. 3', '21 SHEETS'], ['cover4.jpg', 'VOL. 4', '20 SHEETS']]);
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
