// 数字の見える化：桁メーター・潜行の階ごとグラフ・式の項の名前
import { h } from './dom.js';
import { Big } from '../engine/big.js';

export const digitsOf = (x) => { const b = Big.from(x ?? 0); return b.isZero() || b.isNeg() ? 0 : Math.floor(b.log10()) + 1; };
const lg = (x) => { const b = Big.from(x ?? 0); return b.isZero() || b.isNeg() ? 0 : b.log10(); };

/** 桁の呼び名（大きくなるほどバカになる） */
export function digitTitle(d) {
  if (d >= 1000) return 'ター';
  if (d >= 300) return '議論の余地なし';
  if (d >= 100) return '神の領域';
  if (d >= 48) return '天文学';
  if (d >= 24) return '国家予算×国家予算';
  if (d >= 13) return '国家予算';
  if (d >= 9) return '億';
  return '';
}

/** 桁メーター：こちらの論破値と、狙った敵の主張を桁で並べる。v・claim は Big */
export function digitMeter(v, claim) {
  const dv = lg(v); const dc = claim == null ? null : lg(claim);
  const top = Math.max(4, Math.ceil(Math.max(dv, dc ?? 0) * 1.12) + 1);
  const pv = Math.min(100, (dv / top) * 100);
  const pc = dc == null ? 0 : Math.min(100, (dc / top) * 100);
  const diff = dc == null ? null : Math.floor(dv) - Math.floor(dc);
  const win = dc != null && Big.from(v ?? 0).gte(Big.from(claim));
  const over = win && dv - (dc ?? 0) >= 3;
  const label = dc == null ? `${digitsOf(v)}桁` : win ? (over ? `規格外 +${diff}桁` : `貫通${diff > 0 ? ` +${diff}桁` : ''}`) : `あと${Math.max(1, -diff)}桁`;
  const title = digitTitle(digitsOf(v));
  return h(`div.dmeter${win ? '.win' : ''}${over ? '.over' : ''}`, {}, [
    h('div.dmbar', {}, [
      h('i.dmv', { style: { width: `${pv}%` } }),
      dc == null ? null : h('i.dmc', { style: { left: `${pc}%` } }),
    ]),
    h('span.dml', { text: `${title ? `${title}・` : ''}${label}` }),
  ]);
}

/** 潜行の階ごとグラフ：最大の一撃の桁（赤）と敵の主張の桁（墨）。floors＝{ 階: { v, c, god? } } */
export function diveGraph(floors) {
  const ks = Object.keys(floors || {}).map(Number).sort((a, b) => a - b);
  if (!ks.length) return null;
  const W = 320; const H = 150; const L = 30; const R = 8; const T = 10; const Bm = 22;
  const maxY = Math.max(3, ...ks.map((k) => Math.max(floors[k].v, floors[k].c))) * 1.08;
  const x0 = ks[0]; const x1 = Math.max(ks.at(-1), x0 + 1);
  const X = (f) => L + ((f - x0) / (x1 - x0)) * (W - L - R);
  const Y = (d) => T + (1 - d / maxY) * (H - T - Bm);
  const line = (key) => ks.map((k, i) => `${i ? 'L' : 'M'}${X(k).toFixed(1)},${Y(floors[k][key]).toFixed(1)}`).join(' ');
  const ticksY = []; const stepY = maxY > 60 ? 20 : maxY > 24 ? 10 : maxY > 10 ? 4 : 2;
  for (let d = 0; d <= maxY; d += stepY) ticksY.push(`<line x1="${L}" x2="${W - R}" y1="${Y(d)}" y2="${Y(d)}" class="gl"/><text x="${L - 4}" y="${Y(d) + 3}" class="gy">${d}</text>`);
  const ticksX = []; const stepX = Math.max(1, Math.ceil((x1 - x0) / 8));
  for (let f = x0; f <= x1; f += stepX) ticksX.push(`<text x="${X(f)}" y="${H - 6}" class="gx">B${f}</text>`);
  const marks = ks.filter((k) => floors[k].god?.length).map((k) => `<text x="${X(k)}" y="${Y(floors[k].v) - 6}" class="gg">神</text>`);
  const dots = ks.map((k) => `<circle cx="${X(k)}" cy="${Y(floors[k].v)}" r="2.6" class="dv${floors[k].v >= floors[k].c ? ' w' : ''}"/>`);
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="dgraph">${ticksY.join('')}${ticksX.join('')}<path d="${line('c')}" class="lc"/><path d="${line('v')}" class="lv"/>${dots.join('')}${marks.join('')}</svg>`;
  return h('div.dgwrap', {}, [
    h('div.dglegend', {}, [h('span.kv', { text: '━ 最大の一撃' }), h('span.kc', { text: '━ 敵の主張' }), h('span.q', { text: '（桁）' })]),
    h('div', { html: svg }),
  ]);
}
