// content.json + HTML 템플릿 → 슬라이드별 PNG (1080x1350)
// 사용법: node render.mjs <content.json 경로> <출력 폴더>
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { chromium } from 'playwright';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATES = resolve(__dirname, '..', 'templates');
const W = 1080, H = 1350;

const contentPath = process.argv[2];
const outDir = process.argv[3];
if (!contentPath || !outDir) {
  console.error('Usage: node render.mjs <content.json> <outDir>');
  process.exit(1);
}

const content = JSON.parse(readFileSync(contentPath, 'utf-8'));
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

// {{key}} 치환 (HTML 이스케이프 + 줄바꿈 처리)
function esc(s = '') {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');
}
function fill(tpl, data) {
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => esc(data[k] ?? ''));
}

const CSS = readFileSync(join(TEMPLATES, 'style.css'), 'utf-8');
const templateCache = {};
function template(type) {
  const file = { cover: 'cover.html', body: 'body.html', cta: 'cta.html' }[type];
  if (!file) throw new Error(`Unknown slide type: ${type}`);
  if (!templateCache[type]) {
    // 상대경로 <link> 를 인라인 <style> 로 치환 (setContent 에는 base URL 이 없음)
    const raw = readFileSync(join(TEMPLATES, file), 'utf-8');
    templateCache[type] = raw.replace(
      /<link[^>]*href="style\.css"[^>]*>/,
      `<style>${CSS}</style>`
    );
  }
  return templateCache[type];
}

const launchOpts = {};
const exe = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
if (existsSync(exe)) launchOpts.executablePath = exe;
const browser = await chromium.launch(launchOpts);
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });

const total = content.slides.length;
let i = 0;
for (const slide of content.slides) {
  i++;
  const num = String(i).padStart(2, '0');
  const data = {
    ...slide,
    topic: content.topic ?? '',
    footer: content.footer ?? slide.footer ?? '',
    page: `${i} / ${total}`,
  };
  const html = fill(template(slide.type), data);
  // CSS 상대경로(style.css) 해석을 위해 templates 폴더 기준 baseURL 사용
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const out = join(outDir, `${num}_${slide.type}.png`);
  await page.locator('.card').screenshot({ path: out });
  console.log('rendered', out);
}

await browser.close();
console.log(`\nDone: ${total} cards -> ${outDir}`);
