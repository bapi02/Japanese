// 표지 세트: 1권 노트 사진을 바탕으로 권마다 물건을 하나씩 더함 (2권 +연필, 3권 +지우개, 4권 +스탠드), 0권은 같은 자리에 빈 원고지
// node gen-cover-set.js <step> [variant]   step: v2 | v3 | v4 | v4b | v0     결과: cover/draft/<step>[_n].png
// 앞 단계 결과를 다음 단계의 입력으로 써서 노트·연필 자리가 권마다 똑같이 유지되게 함
const fs = require('fs'); const path = require('path');
const DIR = path.join(__dirname, 'cover'); const D = path.join(DIR, 'draft');
const KEEP = 'This is an edit of the given photograph. Keep the backdrop, the lighting direction, the color grading, the framing and every existing object exactly as they are, pixel for pixel where possible: same position, same angle, same size. Photorealistic minimalist studio product photograph, muted desaturated colors, extremely clean. No text, no letters, no logos anywhere.';
const STEPS = {
  v2: { from: path.join(DIR, 'cover.jpg'), prompt: `${KEEP} Add exactly one new object: a plain wooden pencil in natural unpainted pale cedar wood, freshly sharpened, without an eraser cap and without any printing, lying flat on the backdrop in the empty space below and in front of the notebook, roughly parallel to the notebook's lower front edge, about three quarters as long as that edge, with one soft shadow that matches the existing light from the upper left.` },
  v3: { from: path.join(D, 'v2.png'), prompt: `${KEEP} Add exactly one new object: a small plain white block eraser with a blank off-white paper sleeve, lying flat on the backdrop in the empty space to the upper right of the notebook, slightly rotated, with two or three tiny eraser crumbs beside it and one soft shadow that matches the existing light. The notebook and the pencil stay exactly where they are.` },
  v4: { from: path.join(D, 'v3.png'), prompt: `${KEEP} Add exactly one new object: a minimalist desk lamp in matte cream-white metal. Only the round lamp shade and a short piece of its thin arm enter the frame from the top left corner, pointing down toward the notebook. The lamp is switched on and casts a soft, warm, round pool of light over the notebook, the pencil and the eraser, while the corners of the backdrop fall off very slightly darker. The scene stays bright, calm and clean. The notebook, the pencil and the eraser stay exactly where they are.` },
  // 4권 다른 안: 위쪽 표지 글자 자리를 비워 두고 스탠드가 왼쪽 가장자리에서 들어옴
  v4b: { from: path.join(D, 'v3.png'), prompt: `${KEEP} Add exactly one new object: a minimalist desk lamp in matte cream-white metal. Its thin arm enters the frame from the LEFT edge of the image, clearly below the top (about one fifth of the way down), and its round shade hangs in the empty space above and to the left of the notebook, pointing down toward the notebook. The top eighth of the image must stay completely empty backdrop with nothing in it. The lamp is switched on and casts a soft, warm, round pool of light over the notebook, the pencil and the eraser, while the corners of the backdrop fall off very slightly darker. The scene stays bright, calm and clean. The notebook, the pencil and the eraser stay exactly where they are.` },
  v0: { from: path.join(DIR, 'cover.jpg'), prompt: `This is an edit of the given photograph. Keep the backdrop, the lighting, the color grading and the framing exactly as they are. Replace the notebook with one single loose sheet of Japanese manuscript paper (genko yoshi): a thin cream-white sheet printed with a fine pale warm-brown grid of small empty squares arranged in vertical columns with narrow gaps between the columns. The sheet lies flat on the backdrop in exactly the same position, the same rotation and the same perspective as the notebook had, about the same footprint, with only a very thin soft shadow because it is a single sheet, one corner lifted very slightly. Every square is completely empty: no writing, no characters, no text, no logos. Photorealistic minimalist studio product photograph, muted desaturated colors, extremely clean.` },
};
(async () => {
  const step = process.argv[2]; const n = process.argv[3] || ''; const s = STEPS[step]; if (!s) throw new Error('step?');
  const fd = new FormData();
  fd.append('model', process.env.IMG_MODEL || 'gpt-image-2.6-sunburst'); fd.append('prompt', s.prompt); fd.append('size', '1024x1536'); fd.append('quality', process.env.IMG_QUALITY || 'medium');
  if (!fs.existsSync(s.from)) s.from = s.from.replace(/\.png$/, '.jpg');   // 원본 PNG 는 git 에 없으므로 저장해 둔 JPG 로 대신함
  const buf = fs.readFileSync(s.from); fd.append('image', new Blob([buf], { type: s.from.endsWith('.png') ? 'image/png' : 'image/jpeg' }), path.basename(s.from));
  const r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { authorization: 'Bearer proxy-injected' }, body: fd });
  const j = await r.json();
  if (!r.ok) { console.error(r.status, JSON.stringify(j).slice(0, 400)); process.exit(1); }
  const out = path.join(D, `${step}${n ? '_' + n : ''}.png`); fs.writeFileSync(out, Buffer.from(j.data[0].b64_json, 'base64'));
  console.log('ok', out, JSON.stringify(j.usage || {}));
})();
