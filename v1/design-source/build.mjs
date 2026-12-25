// Builds self-contained HTML from screens.html:
//   dist/preview.html  (with a tiny dev script: ?only=<screen id> shows one screen)
//   dist/figma.html    (no script; for Figma import, 20 screens at a time)
//   dist/app.html      (tappable version in Marathi, Hindi and English: app-shell.html + lang.mjs)
// Inlines Google Fonts (Anek Latin + Anek Devanagari), icons, and img/*.jpg as data URIs.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as J from './jobs.mjs';
import { DICT, RULES, translate } from './lang.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const GF = 'https://fonts.googleapis.com/css2?family=Anek+Latin:wght@400..700&family=Anek+Devanagari:wght@400..700&display=swap';

const C = { ink: '#1B1916', ink2: '#57534D', ink3: '#6E6963', white: '#FFFFFF', accent: '#116B4B', red: '#C62828', orange: '#C2570C' };

// 24px grid, stroke icons (Lucide-style geometry)
const I = {
  'arrow-right': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  'map-pin': '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  'calendar-check': '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>',
  'calendar-range': '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M3 10h18"/><path d="M8 2v4"/><path d="M17 14h-6"/><path d="M13 18H7"/><path d="M7 14h.01"/><path d="M17 18h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  grid: '<rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  home: '<path d="M3 10.2a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10.2V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M15 21v-7a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v7"/>',
  navigation: '<path d="M3 11 22 2l-9 19-2-8-8-2z"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/>',
  bed: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
  rupee: '<path d="M6 3h12"/><path d="M6 8h12"/><path d="m6 13 8.5 8"/><path d="M6 13h3"/><path d="M9 13c6.667 0 6.667-10 0-10"/>',
  'rotate-ccw': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  'shield-check': '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  'id-card': '<rect width="20" height="16" x="2" y="4" rx="2"/><circle cx="8.5" cy="11" r="2.5"/><path d="M5 17c.6-1.5 2-2.3 3.5-2.3S11.4 15.5 12 17"/><path d="M15 10h4"/><path d="M15 14h3"/>',
  shirt: '<path d="M20.4 3.5 16 2a4 4 0 0 1-8 0L3.6 3.5a2 2 0 0 0-1.3 2.2l.6 3.5a1 1 0 0 0 1 .8H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.1a1 1 0 0 0 1-.8l.6-3.5a2 2 0 0 0-1.3-2.2z"/>',
  message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
};

function icon(name, size = 20, color = 'ink') {
  const body = I[name];
  if (!body) throw new Error('unknown icon ' + name);
  const sw = size <= 16 ? 2 : 1.75;
  const col = C[color] || color;
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

function status(tone = 'ink', time = '10:24') {
  const c = C[tone] || tone;
  return `<div class="status${tone === 'white' ? ' light' : ''}"><span>${time}</span><span class="sys">` +
    `<svg width="17" height="12" viewBox="0 0 17 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="${c}"/><rect x="4.5" y="5.5" width="3" height="6.5" rx="1" fill="${c}"/><rect x="9" y="3" width="3" height="9" rx="1" fill="${c}"/><rect x="13.5" y="0" width="3" height="12" rx="1" fill="${c}"/></svg>` +
    `<svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11.6 10.5 8.7a3.7 3.7 0 0 0-5 0z" fill="${c}"/><path d="M3.4 6.7a6.6 6.6 0 0 1 9.2 0" stroke="${c}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M1 4a10 10 0 0 1 14 0" stroke="${c}" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>` +
    `<svg width="25" height="12" viewBox="0 0 25 12"><rect x="0.6" y="0.6" width="21" height="10.8" rx="3.2" stroke="${c}" stroke-opacity="0.45" fill="none" stroke-width="1.2"/><rect x="2.4" y="2.4" width="14.5" height="7.2" rx="1.6" fill="${c}"/><rect x="22.8" y="4" width="1.8" height="4" rx="0.9" fill="${c}" fill-opacity="0.45"/></svg>` +
    `</span></div>`;
}

// Abstract street map with a pin (no real map data)
function map(w = 304, h = 92) {
  const px = Math.round(w * 0.58), py = Math.round(h * 0.52);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">` +
    `<rect width="${w}" height="${h}" fill="#E7E3DA"/>` +
    `<rect x="10" y="8" width="${Math.round(w * 0.3)}" height="${Math.round(h * 0.34)}" rx="5" fill="#DEDAD0"/>` +
    `<rect x="${Math.round(w * 0.72)}" y="${Math.round(h * 0.62)}" width="${Math.round(w * 0.24)}" height="${Math.round(h * 0.3)}" rx="5" fill="#D5DDD0"/>` +
    `<rect x="${Math.round(w * 0.06)}" y="${Math.round(h * 0.68)}" width="${Math.round(w * 0.26)}" height="${Math.round(h * 0.24)}" rx="5" fill="#DEDAD0"/>` +
    `<path d="M-10 ${Math.round(h * 0.6)} L${w + 10} ${Math.round(h * 0.44)}" stroke="#FFFFFF" stroke-width="13"/>` +
    `<path d="M${Math.round(w * 0.38)} -10 L${Math.round(w * 0.44)} ${h + 10}" stroke="#FFFFFF" stroke-width="7"/>` +
    `<path d="M${Math.round(w * 0.8)} -10 L${Math.round(w * 0.76)} ${h + 10}" stroke="#FFFFFF" stroke-width="7"/>` +
    `<path d="M-10 ${Math.round(h * 0.22)} L${Math.round(w * 0.4)} ${Math.round(h * 0.16)}" stroke="#FFFFFF" stroke-width="4"/>` +
    `<circle cx="${px}" cy="${py}" r="15" fill="#1B1916" fill-opacity="0.12"/>` +
    `<circle cx="${px}" cy="${py}" r="7.5" fill="#1B1916"/><circle cx="${px}" cy="${py}" r="2.8" fill="#FFFFFF"/>` +
    `</svg>`;
}

async function fonts() {
  const cache = path.join(DIR, 'fonts', 'fonts.css');
  try { return await fs.readFile(cache, 'utf8'); } catch { /* build cache */ }
  const css = await (await fetch(GF, { headers: { 'User-Agent': UA } })).text();
  let out = '';
  for (const chunk of css.split('/* ').slice(1)) {
    const subset = chunk.slice(0, chunk.indexOf(' */'));
    if (!['devanagari', 'latin', 'latin-ext'].includes(subset)) continue;
    const face = chunk.slice(chunk.indexOf('@font-face'));
    const url = face.match(/url\((https:[^)]+)\)/)[1];
    const buf = Buffer.from(await (await fetch(url, { headers: { 'User-Agent': UA } })).arrayBuffer());
    out += face.replace(url, 'data:font/woff2;base64,' + buf.toString('base64')) + '\n';
  }
  await fs.mkdir(path.dirname(cache), { recursive: true });
  await fs.writeFile(cache, out);
  return out;
}

const PARTS = { ...J, jobchips: J.jobChips };
const parts = (html) => html.replace(/\{\{([a-z0-9]+)(?::([a-z]+))?\}\}/g, (all, k, id) => typeof PARTS[k] === 'function' ? PARTS[k](id) : all);

function draw(html) {
  html = html.replace(/\{\{i:([a-z-]+)(?::(\d+))?(?::([a-zA-Z0-9#]+))?\}\}/g, (_, n, s, c) => icon(n, s ? +s : 20, c || 'ink'));
  html = html.replace(/\{\{status(?::([a-z]+))?(?::(\d\d)(\d\d))?\}\}/g, (_, t, h, m) => status(t || 'ink', h ? `${h}:${m}` : undefined));
  html = html.replace(/\{\{gesture\}\}/g, '<div class="gesture"><i></i></div>');
  html = html.replace(/\{\{map(?::(\d+):(\d+))?\}\}/g, (_, w, h) => map(w ? +w : 304, h ? +h : 92));
  const left = html.match(/\{\{[^}]*\}\}/);
  if (left) throw new Error('unreplaced token ' + left[0]);
  return html;
}

async function photos(html) {
  const names = new Set([...html.matchAll(/img\/([a-z0-9-]+)\.jpg/g)].map((m) => m[1]));
  const data = new Map();
  for (const n of names) data.set(n, 'data:image/jpeg;base64,' + (await fs.readFile(path.join(DIR, 'img', n + '.jpg'))).toString('base64'));
  return html.replace(/img\/([a-z0-9-]+)\.jpg/g, (_, n) => data.get(n));
}

const APP_HEAD = [
  [/<title>.*?<\/title>/, '<title>Jobs</title>'],
  [/<meta name="claude:search"[^>]*>/, '<meta name="claude:search" content="Tappable phone preview of Jobs, powered by QuickVerse, a job portal for Beed city, in Marathi, Hindi and English. Pick a language, pick I need a job or I’m hiring, then browse three tabs: Regular job, One time job and Skilled job, open a job, book it, or post a job. Sample data only. Also: clickable prototype, job app demo.">'],
];

// The tappable version: every screen on its own, plus the jobs the board does not show
async function app(src) {
  let html = src.replace(/<!--dev-->[\s\S]*?<!--\/dev-->/g, '');
  const screens = [...html.matchAll(/<section class="screen[\s\S]*?<\/section>/g)].map((m) => m[0]).join('\n');
  const all = draw(screens + '\n' + J.rest(screens));
  const missing = new Set();
  for (const m of all.replace(/<svg[\s\S]*?<\/svg>/g, '').matchAll(/>([^<>]+)</g)) translate(m[1], 1, DICT, RULES, missing);
  if (missing.size) console.log('NOT TRANSLATED:\n  ' + [...missing].join('\n  '));
  for (const m of all.matchAll(/data-go="([\w-]+)"/g)) if (!['back', 'q'].includes(m[1]) && !all.includes(`id="${m[1]}"`)) throw new Error('no screen ' + m[1]);
  const shell = (await fs.readFile(path.join(DIR, 'app-shell.html'), 'utf8'))
    .replace('/*DICT*/{}', () => JSON.stringify(DICT)).replace('/*RULES*/[]', () => JSON.stringify(RULES)).replace('/*TRANSLATE*/null', () => translate.toString());
  let head = html.slice(0, html.indexOf('<body>'));
  for (const [a, b] of APP_HEAD) head = head.replace(a, b);
  return photos(`${head}<body>\n${all}\n${shell}</body>\n</html>\n`);
}

// Number the screens
function board(html) {
  let n = 0;
  return html.replace(/<section class="screen[\s\S]*?<\/section>/g, (s) =>
    s.replace('aria-label="', () => `aria-label="${String(++n).padStart(2, '0')} `));
}

// Figma takes 20 screens at a time, so they are marked f1, f2 and so on.
// It also reads only the first font of a list, so Marathi and Hindi text name theirs directly
const FIGMA_FONT = `<style>.screen :lang(hi),.screen :lang(mr){font-family:'Anek Devanagari'}</style>\n</head>`;
const groups = (html) => { let n = 0; return html.replace('</head>', FIGMA_FONT).replace(/<section class="screen/g, (s) => `${s} f${Math.floor(n++ / 20) + 1}`); };

async function build() {
  let src = await fs.readFile(path.join(DIR, 'screens.html'), 'utf8');
  src = parts(src.replace('<!--FONTS-->', `<style>\n${await fonts()}</style>`));
  const html = await photos(board(draw(src)));
  const out = {
    'preview.html': html,
    'figma.html': groups(html.replace(/<!--dev-->[\s\S]*?<!--\/dev-->/g, '')),
    'app.html': await app(src),
  };
  await fs.mkdir(path.join(DIR, 'dist'), { recursive: true });
  for (const [name, text] of Object.entries(out)) {
    await fs.writeFile(path.join(DIR, 'dist', name), text);
    console.log('built', name, (text.length / 1024).toFixed(0) + ' KB');
  }
}

build().catch((e) => { console.error(e); process.exit(1); });
