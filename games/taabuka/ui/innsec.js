// 宿の断面図：施設を部屋として並べる。部屋の絵は改装の段で増える。内装（decor）の段は屋根・庭・湯・灯り・看板に出る
import { h } from './dom.js';

const KIMONO = ['#f4efe4', '#7a5a3a', '#d98aa0', '#d6a425'];
const NOREN = ['#7a6a5a', '#2f4f7c', '#2f4f7c', '#5a2a6a'];

// 部屋の位置（viewBox 360×320 の座標）
export const ROOMS = {
  kyakuma: { x: 62, y: 78, w: 152, h: 74, label: '客間' },
  kamidana: { x: 214, y: 78, w: 84, h: 74, label: '神棚' },
  chouba: { x: 62, y: 152, w: 92, h: 76, label: '帳場' },
  shikomi: { x: 154, y: 152, w: 84, h: 76, label: '仕込み場' },
  monooki: { x: 238, y: 152, w: 60, h: 76, label: '物置' },
  kura: { x: 4, y: 128, w: 54, h: 100, label: '蔵' },
  keiko: { x: 302, y: 150, w: 56, h: 78, label: '稽古場' },
};

const lantern = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#xs-glow)"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.35}" fill="#d0402a"/><path d="M${x - r} ${y} h${r * 2}" stroke="#7a1a10" stroke-width=".8"/>`;

/** 部屋の中身（段 lv＝1〜） */
function roomArt(id, lv, R) {
  const { x, y, w, h: hh } = R; const fl = y + hh - 4; const o = [];
  const n = Math.max(1, lv);
  switch (id) {
    case 'chouba': // 帳場：帳場格子と算盤、段ごとに提灯
      o.push(`<rect x="${x + 10}" y="${fl - 22}" width="${w - 30}" height="22" fill="#7a4a2a" stroke="#3a2214"/>`);
      o.push(`<rect x="${x + 16}" y="${fl - 30}" width="22" height="8" fill="#3a2214"/>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${x + 19 + i * 4}" cy="${fl - 26}" r="1.4" fill="#d6a425"/>`).join('')}`);
      o.push(`<path d="M${x + 50} ${fl - 22} v-16 M${x + 58} ${fl - 22} v-16 M${x + 66} ${fl - 22} v-16 M${x + 48} ${fl - 38} h20" stroke="#3a2214" stroke-width="1.6"/>`);
      for (let i = 0; i < Math.min(5, n); i++) o.push(lantern(x + 14 + i * 16, y + 12, 3.2));
      break;
    case 'kura': // 離れの蔵：段ごとに扉の鋲と千両箱
      o.push(`<rect x="${x + 12}" y="${fl - 40}" width="${w - 24}" height="40" fill="#e8e2d4" stroke="#5a4a3a"/><rect x="${x + 18}" y="${fl - 34}" width="${w - 36}" height="34" fill="#2a2520"/>`);
      for (let i = 0; i < Math.min(6, n + 1); i++) o.push(`<rect x="${x + 8 + (i % 3) * 13}" y="${fl - 54 - Math.floor(i / 3) * 9}" width="11" height="8" fill="#a8742a" stroke="#5a3a12"/>`);
      break;
    case 'monooki': // 物置：段ごとに箱が積み上がる
      for (let i = 0; i < Math.min(9, n * 2 + 1); i++) o.push(`<rect x="${x + 6 + (i % 3) * 16}" y="${fl - 14 - Math.floor(i / 3) * 13}" width="15" height="13" fill="${['#b08a5a', '#9a7a4a', '#c8a070'][i % 3]}" stroke="#5a3a22"/>`);
      break;
    case 'kyakuma': // 客間：段ごとに布団と客
      for (let i = 0; i < Math.min(5, n + 1); i++) {
        const bx = x + 8 + i * 28;
        o.push(`<rect x="${bx}" y="${fl - 9}" width="24" height="9" rx="2" fill="${['#e8d8e8', '#d8e4f0', '#f0e2c8'][i % 3]}" stroke="#7a6a7a"/><circle cx="${bx + 5}" cy="${fl - 11}" r="3.6" fill="#f0d8b8"/>`);
      }
      o.push(`<rect x="${x + w - 40}" y="${y + 14}" width="30" height="22" fill="#fbf3dd" stroke="#7a5a3a"/><path d="M${x + w - 25} ${y + 14} v22" stroke="#7a5a3a"/>`);
      break;
    case 'kamidana': // 神棚：段ごとに蝋燭と御札
      o.push(`<path d="M${x + 14} ${y + 30} L${x + w / 2} ${y + 14} L${x + w - 14} ${y + 30} Z" fill="#6a4a2a"/><rect x="${x + 18}" y="${y + 30}" width="${w - 36}" height="18" fill="#e8d6b0" stroke="#6a4a2a"/><rect x="${x + 12}" y="${y + 48}" width="${w - 24}" height="4" fill="#6a4a2a"/>`);
      for (let i = 0; i < Math.min(5, n); i++) o.push(`<rect x="${x + 22 + i * 9}" y="${y + 33}" width="6" height="12" fill="#fff" stroke="#c0392b" stroke-width=".8"/>`);
      for (let i = 0; i < Math.min(4, n); i++) o.push(`<rect x="${x + 14 + i * 18}" y="${fl - 12}" width="3" height="10" fill="#fff8e0"/><circle cx="${x + 15.5 + i * 18}" cy="${fl - 14}" r="4" fill="url(#xs-glow)"/>`);
      break;
    case 'shikomi': // 仕込み場：竈と鍋、段ごとに鍋が増え湯気が立つ
      o.push(`<rect x="${x + 6}" y="${fl - 20}" width="${w - 12}" height="20" fill="#8a7a6a" stroke="#4a3a2a"/>`);
      for (let i = 0; i < Math.min(4, n); i++) {
        const cx = x + 18 + i * 17;
        o.push(`<ellipse cx="${cx}" cy="${fl - 22}" rx="7" ry="4" fill="#2a2520"/><path d="M${cx} ${fl - 28} q-4 -6 0 -12 q4 -6 0 -12" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none"/>`);
      }
      break;
    case 'keiko': // 庭の稽古場：段ごとに巻藁
      for (let i = 0; i < Math.min(4, n + 1); i++) o.push(`<rect x="${x + 8 + i * 12}" y="${fl - 30}" width="5" height="30" fill="#c8a860" stroke="#6a5020"/><path d="M${x + 7 + i * 12} ${fl - 24} h7 M${x + 7 + i * 12} ${fl - 16} h7" stroke="#6a5020"/>`);
      break;
    default: break;
  }
  return o.join('');
}

/**
 * @param {{slots:{id:string,lv:number}[]}} ds 内装の状態
 * @param {Record<string, {lv:number, ok:boolean, name:string}>} fac 施設ごとの段と「改装できる」
 * @param {(id:string)=>void} open 部屋を押したとき
 * @param {()=>void} dive 床下の穴を押したとき
 * @param {()=>void} decor 屋根・看板を押したとき（内装）
 */
export function innSection(ds, fac, open, dive, decor) {
  const L = Object.fromEntries((ds?.slots || []).map((s) => [s.id, s.lv]));
  const lv = (k) => L[k] ?? 0;
  const o = [];
  o.push('<defs><linearGradient id="xs-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2c4a"/><stop offset="1" stop-color="#d9935a"/></linearGradient>'
    + '<radialGradient id="xs-glow"><stop offset="0" stop-color="#ffd27a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="xs-earth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b5a44"/><stop offset="1" stop-color="#2a2018"/></linearGradient>'
    + '<radialGradient id="xs-hole"><stop offset="0" stop-color="#000"/><stop offset=".7" stop-color="#1a1008"/><stop offset="1" stop-color="#3a2a1a"/></radialGradient></defs>');
  o.push('<rect width="360" height="232" fill="url(#xs-sky)"/>');
  for (let i = 0; i < 14; i++) o.push(`<circle cx="${(i * 97) % 360}" cy="${(i * 37) % 60 + 6}" r="${i % 3 ? 0.8 : 1.3}" fill="#fff" fill-opacity=".7"/>`);
  // 屋根（内装：屋根）
  const y = lv('yane');
  const roof = y === 0 ? '#8a8f94' : '#2a2e36';
  o.push(`<path d="M44 80 L180 ${y >= 2 ? 22 : 34} L316 80 Z" fill="${roof}" stroke="#14161a" stroke-width="2"/>`);
  if (y >= 1) o.push(`<path d="M40 82 Q180 ${y >= 2 ? 6 : 20} 320 82" stroke="#4a505a" stroke-width="5" fill="none"/>`);
  if (y >= 3) o.push('<path d="M150 46 q-6 -12 4 -16 q2 8 6 10 z" fill="#d6a425"/><path d="M210 46 q6 -12 -4 -16 q-2 8 -6 10 z" fill="#d6a425"/>');
  // 看板（内装：看板）
  const k = lv('kanban');
  o.push(`<rect x="150" y="56" width="60" height="16" rx="2" fill="${['#c9b48e', '#9a6a3a', '#1d1a16', '#d6a425'][k]}" stroke="#3a2a22"/><text x="180" y="68" text-anchor="middle" font-size="11" font-weight="900" font-family="serif" fill="${k === 2 ? '#d6a425' : k === 3 ? '#7a1a10' : '#3a2a22'}">ター宿</text>`);
  // 建物の枠（断面）
  o.push('<rect x="60" y="78" width="240" height="152" fill="#efe3c8" stroke="#3a2214" stroke-width="3"/>');
  o.push('<rect x="60" y="150" width="240" height="4" fill="#3a2214"/>');
  // 離れ（蔵）と庭
  o.push('<path d="M0 132 L31 112 L62 132 Z" fill="#3a3a3a"/><rect x="4" y="130" width="54" height="100" fill="#f4f0e6" stroke="#3a2214" stroke-width="2"/>');
  const n = lv('niwa');
  o.push('<rect x="300" y="196" width="60" height="34" fill="#5a6a3a"/>');
  if (n >= 1) o.push('<rect x="344" y="160" width="4" height="40" fill="#5a3a22"/><ellipse cx="346" cy="156" rx="14" ry="8" fill="#2f5a2a"/>');
  if (n >= 3) o.push('<ellipse cx="330" cy="222" rx="20" ry="5" fill="#3a6a8a"/><ellipse cx="324" cy="221" rx="3" ry="1.5" fill="#e8662a"/>');
  // 湯けむり（内装：湯）
  const u = lv('yu');
  for (let i = 0; i < u; i++) o.push(`<path d="M${312 + i * 12} 196 q-5 -9 0 -18 q5 -9 0 -18" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" fill="none"/>`);
  // 灯り（内装：提灯）・暖簾
  const c = lv('chouchin');
  if (c >= 1) o.push(lantern(56, 92, 4), lantern(304, 92, 4));
  if (c >= 2) for (const x of [100, 260]) o.push(lantern(x, 84, 3));
  const nr = lv('noren');
  for (let i = 0; i < 3; i++) o.push(`<rect x="${64 + i * 9}" y="156" width="8" height="12" fill="${NOREN[nr]}"/>`);
  // 女将（帳場）
  const km = lv('kimono');
  o.push(`<circle cx="138" cy="198" r="4" fill="#f0d8b8"/><path d="M138 195 q-5 -4 0 -6 q5 2 0 6" fill="#1d1a16"/><path d="M132 226 L134 203 h8 L144 226 Z" fill="${KIMONO[km]}" stroke="#3a2a22" stroke-width=".8"/>`);
  // 部屋の中身
  for (const [id, R] of Object.entries(ROOMS)) {
    if (!fac[id]) continue;
    o.push(`<rect x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}" fill="none" stroke="#3a221440" stroke-width="1"/>`);
    o.push(roomArt(id, fac[id].lv, R));
  }
  // 地面と床下の穴
  o.push('<rect y="230" width="360" height="90" fill="url(#xs-earth)"/>');
  o.push('<path d="M150 230 h60 l-6 18 h-48 z" fill="#4a3a2a"/><ellipse cx="180" cy="284" rx="56" ry="26" fill="url(#xs-hole)"/>');
  for (let i = 0; i < 6; i++) o.push(`<path d="M${160 + i * 8} ${262 + (i % 2) * 6} l2 6" stroke="#7a6a5a" stroke-width="1.2"/>`);
  o.push('<path d="M168 248 v26 M192 248 v26 M168 256 h24 M168 266 h24" stroke="#a08a6a" stroke-width="2"/>');
  const svg = `<svg viewBox="0 0 360 320" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">${o.join('')}</svg>`;
  const P = (v, t) => `${(v / t) * 100}%`;
  const btns = Object.entries(ROOMS).filter(([id]) => fac[id]).map(([id, R]) => h(`button.xroom${fac[id].ok ? '.ok' : ''}`, {
    type: 'button', onclick: () => open(id),
    style: { left: P(R.x, 360), top: P(R.y, 320), width: P(R.w, 360), height: P(R.h, 320) },
  }, [h('span.xn', {}, [h('b', { text: fac[id].name }), h('i', { text: `Lv${fac[id].lv}` })]), fac[id].ok ? h('span.xtag', { text: '改装' }) : null]));
  return h('div.xsec', {}, [
    h('div.xart', { html: svg }),
    ...btns,
    h('button.xroof', { type: 'button', onclick: decor, style: { left: P(110, 360), top: P(30, 320), width: P(140, 360), height: P(46, 320) } }, [h('span', { text: '内装' })]),
    h('button.xhole', { type: 'button', onclick: dive, style: { left: P(120, 360), top: P(250, 320), width: P(120, 360), height: P(64, 320) } }, [h('b', { text: '穴へ' })]),
  ]);
}
