// 極神札（ゲームを壊す札）。札の定義の god: [{ p: 力の名前, ...引数 }] と、型（owned.kata＝極神札のIDの並び）で効く。
// 力は「その札が採点されたとき」に発動する。この出しの論破値をいじる力・戦闘のあいだ残る力・敵をいじる力・潜行に残る力がある。
// 数は桁（log10）で扱う。Big.fromLog・powr で天井（MAXLOG）まで壊れていい。

import { Big, ZERO } from './big.js';

const CATS13 = ['食べ物', '死', '宿', '動物', 'スレ', '湯', '校庭', '速さ', '格ゲー', 'ター', '老', '麺', 'ロボ'];
const BOSS = ['層主', '底の主'];
const lg = (x) => { const b = Big.from(x ?? 0); return b.isZero() || b.isNeg() ? 0 : b.log10(); };
const digits = (x) => { const b = Big.from(x ?? 0); return b.isZero() || b.isNeg() ? 0 : Math.floor(b.log10()) + 1; };
const isBoss = (e) => BOSS.includes(e.kind);

/** 札が持つ力（極神札そのもの＋型）。amp：型を同じカテゴリの札に宿すと 1.5 倍 */
export function powersOf(content, card) {
  const out = [];
  const def = content.cards?.[card.id];
  for (const p of def?.god || []) out.push({ ...p, from: card.id, name: def.name, amp: 1 });
  for (const gid of card.kata || []) {
    const g = content.cards?.[gid];
    if (!g?.god) continue;
    const same = (card.cat || def?.cat || []).some((c) => (g.cat || []).includes(c));
    for (const p of g.god) out.push({ ...p, from: gid, name: g.name, amp: same ? 1.5 : 1, kata: true });
  }
  return out;
}

/** その札が極神の力を持つか */
export const bearsGod = (content, card) => !!(content.cards?.[card.id]?.god?.length || card.kata?.length);

function state(B) {
  B.god ||= { stack: 0, grow: 0, growK: 0, heat: 0, skip: 0, save: 0, age: {}, resist: {}, used: [], pending: [], first: true, plays: 0, scoredBy: [] };
  return B.god;
}

/** 力の値 X（of） */
function X(of, sc, B, env, L) {
  const D = env.dive;
  const t = B.enemies[sc.target] && !B.enemies[sc.target].dead ? B.enemies[sc.target] : B.enemies.find((e) => !e.dead);
  switch (of) {
    case 'floor': return B.floor || 1;
    case 'turn': return B.turn || 1;
    case 'plays': return Math.max(1, B.stats?.plays || 1);
    case 'hand': return B.hand.length;
    case 'deck': return B.hand.length + B.draw.length + B.discard.length;
    case 'cards': return (sc.played || []).length;
    case 'scored': return (sc.scored || []).length;
    case 'digits': return Math.floor(L) + 1;
    case 'claim': return t ? digits(t.claim) : 0;
    case 'zeni': return digits((D?.zeni || 0) + (B.zeni || 0));
    case 'presence': return B.presence || 0;
    case 'curses': return D?.curses?.length ?? 0;
    case 'hpLost': return Math.max(0, (B.maxHp || 0) - (B.hp || 0));
    case 'hpPct': return Math.round((1 - (B.hp || 0) / Math.max(1, B.maxHp || 1)) * 10);
    case 'kills': return (D?.stats?.kills || 0) + B.enemies.filter((e) => e.dead).length;
    case 'dead': return B.enemies.filter((e) => e.dead).length;
    case 'cats': return new Set((sc.scored || []).flatMap((c) => c.cat || [])).size;
    case 'seats': return (B.seats || []).length;
    case 'gods': return [...B.hand, ...B.draw, ...B.discard, ...(sc.played || [])].filter((c) => bearsGod(env.content, c)).length;
    case 'overlap': return Math.max(1, ...Object.values(sc.overlap || {}));
    case 'discard': return B.discard.length;
    case 'enemies': return B.enemies.filter((e) => !e.dead).length;
    case 'rooms': return D?.stats?.rooms || 0;
    case 'depth': return B.depth || 0;
    case 'misses': return B.god?.miss || 0;
    default: return 0;
  }
}

// ───────────── この出しの論破値をいじる力（L＝log10 V を返す） ─────────────
const SCORE = {
  pow: (P, L) => L * P.k,
  exp: (P, L, x) => L + P.k * x * Math.log10(P.base ?? 10),
  mulx: (P, L, x) => L + (P.e ?? 1) * Math.log10(Math.max(1, x + (P.plus ?? 0))),
  flat: (P, L) => L + P.log,
  selfpow: (P, L, x) => L + (P.k ?? 1) * x * Math.log10(Math.max(1, x)),
  powx: (P, L, x) => L * Math.max(1, Math.min(P.cap ?? 13, x)),
  nines: (P, L, x) => Math.max(L, x * (P.per ?? 1)),
  digitsPow: (P, L, _x, c) => { const n = Math.max(1, Math.min(P.cap ?? 8, Math.floor(L - c.claimL) + 1)); return L + n * Math.log10(Math.max(2, Math.floor(L) + 1)); },
  catPow: (P, L, _x, c) => L + Object.values(c.sc.overlap || {}).reduce((s, n) => s + (n - 1) * Math.log10(P.base ?? 1.5) - Math.log10(1 + 0.5 * (n - 1)), 0),
  allCats: (P, L, _x, c) => { const n = Math.max(1, (c.sc.scored || []).length); return L + CATS13.length * Math.log10(1 + 0.5 * (n - 1)) * (P.k ?? 1); },
  addMul: (P, L, _x, c) => { const add = (c.sc.steps || []).filter((s) => s.type === 'S').reduce((s, st) => s + Math.max(0, Number(Big.from(st.add).toNumber()) || 0), 0); return L + Math.max(1, (c.sc.scored || []).length) * Math.log10(1 + add / (P.div ?? 20)); },
  curse: (P, L, x) => L + (x + 1) * Math.log10(P.base ?? 2),
  memory: (P, L, _x, c) => (c.G.first ? Math.max(L, lg(c.D?.stats?.maxV) + (P.add ?? 0)) : L),
  echo: (P, L, _x, c) => Math.max(L, lg(c.D?.stats?.maxV) + (P.add ?? 1)),
  age: (P, L, _x, c) => { const a = (c.G.age[c.card.uid] || 0) + (c.real ? 1 : 1); return L + (P.e ?? 2) * Math.log10(1 + a) + (a >= 100 ? 100 : 0); },
  slot: (P, L, _x, c) => {
    if (!c.real) return L;
    const r = c.env.rng.next();
    const k = P.k ?? 1;
    const reel = r < 1 / 27 ? ['7', '7', '7'] : r < 1 / 9 ? ['ター', 'ター', 'ター'] : r < 0.4 ? ['7', '7', '鍋'] : ['麺', 'ター', '猫'];
    c.env.api?.log(c.B, { t: 'slot', reel, win: reel[0] === reel[2] });
    if (reel.join() === '7,7,7') { if (c.D) (c.D.stats.jackpots ||= []).push({ floor: c.B.floor, what: '777' }); return L + 2 * k; }
    if (reel[0] === reel[2]) return L + 1 * k;
    return L;
  },
  gamble: (P, L, _x, c) => {
    if (!c.real) return L;
    const r = c.env.rng.next();
    c.G.lastGamble = r < (P.pr ?? 0.5);
    if (!c.G.lastGamble) c.G.miss = (c.G.miss || 0) + 1;
    c.env.api?.log(c.B, { t: 'gamble', win: c.G.lastGamble, name: c.name });
    return L + (c.G.lastGamble ? P.win : (P.lose ?? 0));
  },
};

// ───────────── 戦闘のあいだ残る力（採点されたときに入る） ─────────────
const ARM = {
  stack: (P, c) => { c.G.stack += Math.log10(P.x ?? 10) * c.amp; },
  grow: (P, c) => { c.G.growK += (P.k ?? 1) * c.amp; },
  heat: (P, c) => { c.G.heat = Math.max(c.G.heat, P.start ?? 40); },
  save: (_P, c) => { c.G.save += 1; },
  skip: (P, c) => { c.G.skip += P.n ?? 1; },
  compound: (P, c) => { c.G.compound = Math.max(c.G.compound || 0, P.pct ?? 0.1); },
  rarUp: (_P, c) => { c.G.rarUp = true; },
  keepPouch: (_P, c) => { if (c.D) (c.D.god ||= {}).keepPouch = true; },
  zeniBoost: (P, c) => { c.G.zeniBoost = (c.G.zeniBoost || 1) * (P.mul ?? 2); },
  part: (_P, c) => { c.G.part = (c.G.part || 0) + 1; },
};

// ───────────── その場で起きること（論破値を与える前） ─────────────
const ACT = {
  claimRoot: (P, c) => eachEnemy(c, P, (e) => { e.claim = Big.from(e.claim).powr(1 / (P.k ?? 2)).floor(); }),
  claimCut: (P, c) => eachEnemy(c, P, (e) => { e.claim = Big.from(e.claim).div(Big.pow10(P.n ?? 1)).floor(); }),
  claimBinary: (P, c) => eachEnemy(c, P, (e) => { e.claim = Big.fromLog(digits(e.claim) * Math.log10(2)).floor(); }),
  claimShuffle: (P, c) => eachEnemy(c, P, (e) => { const r = c.env.rng.next(); e.claim = Big.from(e.claim).div(Big.fromLog(r * (P.n ?? 4))).floor(); }),
  wipe: (P, c) => {
    for (const e of c.B.enemies.filter((x) => !x.dead)) {
      if (isBoss(e)) { if (!once(c, e, 'wipe')) continue; e.claim = Big.from(e.claim).div(Big.pow10(P.boss ?? 6)).floor(); c.api.log(c.B, { t: 'note', what: `${e.name}は${P.bossLine ?? '耐えた'}` }); }
      else { e.claim = ZERO; c.api.killEnemy(c.B, c.env, e); }
    }
  },
  zeniWipe: (P, c) => {
    for (const e of c.B.enemies.filter((x) => !x.dead)) {
      const add = Math.min(99999, digits(e.claim) * (P.per ?? 5));
      if (isBoss(e)) { if (!once(c, e, 'zeni')) continue; e.claim = Big.from(e.claim).div(Big.pow10(P.boss ?? 6)).floor(); }
      else { e.claim = ZERO; c.api.killEnemy(c.B, c.env, e); }
      c.B.zeni += add; c.api.log(c.B, { t: 'zeni', add, why: `${e.name}の宿代` });
    }
  },
  recruit: (_P, c) => {
    const e = c.target; if (!e || e.dead) return;
    if (isBoss(e)) { if (!once(c, e, 'recruit')) return; e.claim = Big.from(e.claim).div(1e4).floor(); c.api.log(c.B, { t: 'note', what: `${e.name}は宿帳に名前を書きかけてやめた` }); return; }
    e.claim = ZERO; c.api.killEnemy(c.B, c.env, e); c.B.zeni += 30; c.api.log(c.B, { t: 'note', what: `${e.name}は宿で働くことになった` });
  },
  stun: (P, c) => { for (const e of c.B.enemies.filter((x) => !x.dead)) e.skip = Math.max(e.skip || 0, isBoss(e) ? (P.boss ?? 1) : (P.turns ?? 3)); },
  atkZero: (_P, c) => { for (const e of c.B.enemies.filter((x) => !x.dead)) e.atk = 0; },
  heal: (P, c) => { const add = Math.round(c.B.maxHp * (P.pct ?? 0.5)); c.B.hp = Math.min(c.B.maxHp, c.B.hp + add); c.api.log(c.B, { t: 'hp', add, hp: c.B.hp }); },
  plays: (P, c) => c.api.addMod(c.B, 'plays', P.n ?? 1, 'turn'),
  hand: (P, c) => c.api.addMod(c.B, 'handSize', P.n ?? 1, 'battle'),
  maxPlay: (P, c) => { c.B.maxPlay = Math.max(c.B.maxPlay || 5, P.n ?? 99); },
  draw: (P, c) => c.api.drawCards(c.B, c.env, P.n ?? 3),
  spawn: (P, c) => { for (let i = 0; i < (P.n ?? 1); i++) { const s = c.api.spawnCard(c.B, c.env, { id: c.card.id, copy: true, from: c.card, place: P.place ?? '手札' }); if (c.card.kata) s.kata = c.card.kata.slice(); } },
  godTier: (_P, c) => { for (const cat of CATS13) { try { c.api.setBanzuke(c.B, c.env, cat, 'God', { name: c.name }); } catch { /* 段が無い */ } } },
  presence: (P, c) => { if (c.D) c.D.presence = Math.max(0, (c.D.presence || 0) + (P.n ?? -3)); },
  zeni: (P, c) => { c.B.zeni += P.n ?? 777; c.api.log(c.B, { t: 'zeni', add: P.n ?? 777, why: c.name }); },
};
const ageUp = (c) => { c.G.age[c.card.uid] = (c.G.age[c.card.uid] || 0) + 1; };

function once(c, e, k) { const key = `${e.uid}:${k}`; if (c.G.resist[key]) return false; c.G.resist[key] = true; return true; }
/** 敵ごとに。主（層主・底の主）は1回の戦闘で1回だけ受ける（P.boss が false なら主には効かない） */
function eachEnemy(c, P, fn) {
  const list = P.all === false ? [c.target].filter(Boolean) : c.B.enemies.filter((e) => !e.dead);
  for (const e of list) {
    if (e.dead) continue;
    if (isBoss(e) && (P.boss === false || !once(c, e, P.p))) continue;
    fn(e);
  }
}

/** 戦闘に差し込む（openBattle が呼ぶ）。api は battle.js の API */
export function attachGod(env, api) {
  const reg = { group: 'seat', index: -100, owner: { kind: 'god' }, tag: 'battle' };
  const C = env.content;
  const bearers = (list) => (list || []).map((card) => ({ card, P: powersOf(C, card) })).filter((x) => x.P.length);

  // 複利（潜行に残る）：出しの最初に強さを足す
  env.hooks.add('score.order', (sc, next) => {
    const D = env.dive;
    const add = D?.god?.compoundS;
    if (add && !Big.from(add).isZero()) sc.addS(Big.from(add), { kind: 'god', name: '複利' });
    next();
  }, reg);

  env.hooks.add('score.final', (sc, next) => {
    next();
    const B = sc.battle; const G = state(B); const D = env.dive;
    const real = !sc.predict;
    const fi = sc.steps.map((s) => s.type).lastIndexOf('final');
    const fin = fi >= 0 ? sc.steps.splice(fi, 1)[0] : null;
    let V = Big.from(sc.V);
    const t = B.enemies[sc.target] && !B.enemies[sc.target].dead ? B.enemies[sc.target] : B.enemies.find((e) => !e.dead);
    const claimL = t ? lg(t.claim) : 0;
    const push = (type, extra) => sc.steps.push({ type, phase: 'final', S: sc.S, M: sc.M, ...extra });
    const mulLog = (dl, src) => { if (!(dl > 0.0001) && !(dl < -0.0001)) return; V = V.mul(Big.fromLog(dl)); push('xV', { src, mul: Big.fromLog(dl) }); };
    let fired = false;
    let preStack = 0; let preHeat = 0;
    const patched = B.godPatched === B.turn;
    if (patched && bearers(sc.scored).length) push('note', { what: '修正パッチ中（極神の力が止まっている）', src: { kind: 'god', name: '修正パッチ' } });
    for (const { card, P } of patched ? [] : bearers(sc.scored)) {
      for (const p of P) {
        const src = { kind: 'god', name: p.name, id: p.from };
        const c = { sc, B, env, D, G, card, amp: p.amp, real, claimL, name: p.name };
        if (SCORE[p.p]) {
          const L0 = V.isZero() ? 0 : V.log10();
          const x = X(p.of, sc, B, env, L0);
          if (p.p === 'pow') { const k = 1 + (p.k - 1) * p.amp; V = V.powr(k); push('pow', { src, pow: Math.round(k * 100) / 100 }); fired = true; continue; }
          const L1 = SCORE[p.p](p, L0, x, c);
          if (L1 !== L0) { mulLog((L1 - L0) * p.amp, src); fired = true; }
        }
        if (real && ARM[p.p]) { ARM[p.p](p, c); fired = true; }
        if (!real && p.p === 'stack') preStack += Math.log10(p.x ?? 10) * p.amp;
        if (!real && p.p === 'heat') preHeat = Math.max(preHeat, p.start ?? 40);
        if (real && ACT[p.p]) { G.pending.push({ p, card, name: p.name, amp: p.amp }); fired = true; }
        if (real && p.p === 'age') ageUp(c);
      }
      if (real && fired) { G.used.push(card.id); }
    }
    // 全ツッパ：採点札1枚ごとに×per
    if (B.allInNow) { const per = env.balance.economy.allIn?.per ?? 3; mulLog(Math.log10(per) * Math.max(1, (sc.scored || []).length), { kind: 'god', name: '全ツッパ' }); }
    // 確変：おふざけ札・博打札で突入。突入中は出しごとに当たり
    const KH = env.balance.economy.kakuhen;
    if (KH && D && real) {
      const joke = (sc.played || []).some((c) => C.sets?.[C.cards?.[c.id]?.set]?.joke || C.cards?.[c.id]?.kakuhen);
      if (!D.kakuhen && joke && env.rng.chance(KH.enter + ((B.floor || 1) >= 17 ? KH.deepEnter : 0))) { D.kakuhen = true; env.api?.log(B, { t: 'god', name: '確変突入', p: 'kakuhen' }); }
      else if (D.kakuhen && env.rng.chance(KH.hit)) { mulLog(Math.log10(KH.mul), { kind: 'god', name: '確変当たり' }); env.api?.log(B, { t: 'god', name: '確変当たり！', p: 'kakuhenHit' }); }
    }
    // 戦闘のあいだ残る力（この出しにも）
    if ((G.stack || preStack) && !patched) mulLog(G.stack + preStack, { kind: 'god', name: '累積' });
    if (G.grow && !patched) mulLog(G.grow, { kind: 'god', name: '伸びた' });
    const heatNow = Math.max(G.heat, preHeat);
    if (heatNow > 0 && !patched) mulLog(Math.log10(heatNow), { kind: 'god', name: `湯温${heatNow}℃` });
    sc.V = V.floor();
    if (sc.V.lt(1) && !Big.from(fin?.V ?? 0).lt(1)) sc.V = Big.from(1);
    push('final', { V: sc.V, ...(fin ? { S: fin.S, M: fin.M } : {}) });
    if (real) { G.first = false; G.plays += 1; }
  }, reg);

  // 敵をいじる力は、論破値を与える前に
  env.hooks.add('damage.apply', (dc, next) => {
    const B = dc.battle; const G = state(B);
    const list = G.pending.splice(0);
    for (const q of list) {
      const target = B.enemies[dc.target] && !B.enemies[dc.target].dead ? B.enemies[dc.target] : B.enemies.find((e) => !e.dead);
      const c = { B, env, D: env.dive, G, card: q.card, api: env.api ?? API_FALLBACK, target, name: q.name, amp: q.amp };
      try { ACT[q.p.p](q.p, c); } catch (err) { (env.api?.log ?? (() => {}))(B, { t: 'error', hook: 'god', owner: { kind: 'god', id: q.card.id }, message: String(err.message ?? err) }); }
      env.api?.log(B, { t: 'god', name: q.name, p: q.p.p });
    }
    next();
  }, reg);

  env.hooks.add('turn.start', (tc, next) => {
    const B = tc.battle; const G = state(B);
    if (G.growK) G.grow += G.growK;
    if (G.heat > 0) {
      G.heat += 10;
      if (G.heat > 100) {
        for (const e of B.enemies.filter((x) => !x.dead)) {
          if (isBoss(e)) e.claim = Big.from(e.claim).powr(0.5).floor();
          else { e.claim = ZERO; env.api.killEnemy(B, env, e); }
        }
        env.api.log(B, { t: 'god', name: '湯が沸騰した', p: 'boil' });
        G.heat = 40;
      }
    }
    next();
  }, reg);

  env.hooks.add('enemy.act', (ec, next) => {
    const B = ec.battle; const G = state(B);
    if (G.skip > 0) { env.api.log(B, { t: 'act', enemy: ec.enemy.uid, name: ec.enemy.name, act: '出番を飛ばされた' }); }
    else next();
    if (B.hp <= 0 && G.save > 0) {
      G.save -= 1;
      B.hp = Math.max(1, Math.round(B.maxHp * 0.5));
      const blast = B.stats?.totalV ?? ZERO;
      env.api.log(B, { t: 'god', name: '辞世の句', p: 'save' });
      for (const e of B.enemies.filter((x) => !x.dead)) {
        e.claim = Big.from(e.claim).sub(blast);
        if (e.claim.lte(0)) { e.claim = ZERO; env.api.killEnemy(B, env, e); }
      }
    }
  }, reg);

  env.hooks.add('turn.end', (tc, next) => {
    next();
    const G = state(tc.battle);
    if (G.skip > 0) G.skip -= 1;
  }, reg);

  env.hooks.add('battle.end', (bc, next) => {
    const B = bc.battle; const G = state(B); const D = env.dive;
    if (bc.result === 'win') {
      if (G.compound && D) { (D.god ||= {}); D.god.compoundS = Big.from(D.god.compoundS ?? 0).add(Big.from(B.stats?.maxV ?? 0).mul(G.compound)).floor(); }
      if (G.zeniBoost && B.zeni > 0) { const z = Math.min(1e9, Math.round(B.zeni * G.zeniBoost)); env.api.log(B, { t: 'zeni', add: z - B.zeni, why: '極神' }); B.zeni = z; }
      if (G.part) { const z = Math.min(1e9, Math.round((B.zeni || 1) * 2 ** Math.min(20, G.plays))); env.api.log(B, { t: 'zeni', add: z - B.zeni, why: `Part${G.plays + 1}` }); B.zeni = z; }
      if (G.rarUp && D) D.god = { ...(D.god || {}), rarUp: (D.god?.rarUp || 0) + 1 };
    }
    B.godUsed = [...new Set(G.used)];
    next();
  }, reg);
}

const API_FALLBACK = { log: () => {}, killEnemy: () => {}, addMod: () => {}, drawCards: () => {}, spawnCard: () => {}, setBanzuke: () => {} };

/** 極神札が落ちる確率（札1枚を引くたび）。B16 から。深く・気配が高いほど上がる */
export function godChance(base, D, floor) {
  const G = base.balance.economy.god;
  if (!G || floor < (G.from ?? 16)) return 0;
  const p = G.base * (G.perFloor ?? 1.12) ** (floor - (G.from ?? 16)) * (1 + (G.perPresence ?? 0.04) * (D.presence || 0)) * (1 + (G.perDepth ?? 0.05) * (D.depth || 0)) * (D.godLuck || 1);
  return Math.min(G.max ?? 0.05, p);
}
