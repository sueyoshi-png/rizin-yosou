// 途中経過の時間割と、動画の上に重ねる文字（点数・順位・優勝の目）。アプリと動画づくりの両方で使う
// 17:45に出した版のアプリ（第9試合で出す設定）から読まれたときは、ページを読み直して新しい設定（第10試合で出す）に切り替える。2回読み直しても古いままなら、そのまま流す
try { if (/[?&]v=1798706631(?!\d)/.test(import.meta.url)) { const n = +(sessionStorage.getItem('mid-reload') || 0); if (n < 2) { sessionStorage.setItem('mid-reload', n + 1); location.reload(); } } } catch {}
// 取りやめ（本人の指示、12/31 18:15「やっぱり消していいよ」）: 入口が出てしまった画面では、すぐ隠して「見た」ことにする。エンディングの邪魔をしない
try { if (typeof document !== 'undefined' && document.getElementById('end') && document.getElementById('endGo')) { localStorage.setItem('mid-v1', '1'); document.getElementById('end').hidden = true; setTimeout(() => { try { const y = scrollY, b = document.querySelector('[role=tab][aria-selected=true]'); if (b) { b.click(); scrollTo(0, y); } } catch {} }, 60); } } catch {} // 隠したあと、画面を描き直させる（全結果がそろっていれば、そのままエンディングの入口が出る）
export const W = 1080, H = 1920;
export const TL = { title: .45, up: 1.25, pill: 1.55, s2: 2.0, laneStep: .14, race: [2.9, 4.7], stamp: [5.0, 5.45, 6.0], s3: 7.4, cell: [7.9, 9.5], best: 9.9, out: 11.2, s4: 11.4, wipe: 12.3, end: 12.8 };
// 画面が揺れる瞬間
export const HITS = [[TL.title, 1.6], [TL.stamp[2], 1.1], [TL.s3, .9], [TL.s4 + .15, 1]];
export const LY = [700, 1010, 1320], LH = 280, LX = 70, LW = 940; // 3人の段
const rnd = n => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const eo = x => 1 - Math.pow(1 - cl(x), 4), eb = x => { x = cl(x); const c = 2.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const sm = x => { x = cl(x); return x * x * (3 - 2 * x); };
const GOLD = '#ecc477', GOLDG = ['#fff6cf', '#ffd766', '#f0ab22', '#9a6210'], SILVG = ['#ffffff', '#dfe4ec', '#aab3c2', '#6f7888'];
const MEDAL = { 1: ['#ffe9a6', '#f0ab22', '#9a6210'], 2: ['#f4f6f9', '#aab1bd', '#666d7a'], 3: ['#f3bd90', '#b8743a', '#6e3d16'] };
const FONT = { m: 'EndMincho,"Hiragino Mincho ProN","Yu Mincho",serif', b: 'EndBebas,"Arial Narrow",sans-serif', a: 'EndAntique,EndMincho,"Hiragino Mincho ProN",serif', s: 'EndSans,"Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif' };
export function shake(t) {
  let h = 0; for (const [a, v] of HITS) if (t >= a - 1e-6) h = Math.max(h, v * Math.exp(-(t - a) * 7.5));
  const fr = Math.floor(t * 30 + 1e-6); return { h, x: (rnd(fr) - .5) * h * .045, y: (rnd(fr + 500) - .5) * h * .035, zoom: 1 + h * .045 };
}
// ---- 文字は1回だけ描いて使い回す
const cache = new Map();
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
function T(str, f, size, o = {}) {
  const key = [str, f, size, o.grad, o.fill, o.maxW, o.glow, o.stroke, o.wt, o.sh].join('|'); let s = cache.get(key); if (s) return s;
  const font = z => `${o.wt || (f == 's' ? 900 : 400)} ${z}px ${FONT[f]}`, m = mk(8, 8).getContext('2d');
  m.font = font(size); let w = m.measureText(str).width, z = size; if (o.maxW && w > o.maxW) { z = size * o.maxW / w; w = o.maxW; }
  const pad = Math.ceil((o.glow || 0) * 2.2 + (o.stroke || 0) + (o.sh ? 24 : 0) + z * .14), cw = Math.ceil(w + pad * 2), ch = Math.ceil(z * 1.32 + pad * 2), c = mk(cw, ch), x = c.getContext('2d');
  x.font = font(z); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  let fs = o.fill || '#fff'; if (o.grad) { const g = x.createLinearGradient(0, ch / 2 - z * .46, 0, ch / 2 + z * .46); o.grad.forEach((cc, i) => g.addColorStop(i / (o.grad.length - 1), cc)); fs = g; }
  const cx = cw / 2, cy = ch / 2 + z * .02;
  if (o.glow) { x.shadowColor = 'rgba(255,190,70,.95)'; x.shadowBlur = o.glow; x.fillStyle = '#fff'; x.fillText(str, cx, cy); x.shadowBlur = 0; }
  if (o.sh) { x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 16; x.shadowOffsetY = 6; x.fillStyle = '#000'; x.fillText(str, cx, cy); x.shadowBlur = 0; x.shadowOffsetY = 0; x.shadowColor = 'transparent'; }
  if (o.stroke) { x.strokeStyle = 'rgba(0,0,0,.85)'; x.lineWidth = o.stroke; x.strokeText(str, cx, cy); }
  x.fillStyle = fs; x.fillText(str, cx, cy);
  s = { c, w: cw, h: ch, tw: w, z }; cache.set(key, s); return s;
}
function put(c, s, x, y, o = {}) {
  const a = o.a ?? 1; if (a <= 0) return; c.save(); c.globalAlpha *= cl(a); c.translate(x, y); const k = o.k ?? 1; c.scale(k * (o.sx || 1), k * (o.sy || 1));
  c.drawImage(s.c, o.align == 'left' ? -(s.w - s.tw) / 2 : o.align == 'right' ? -s.w + (s.w - s.tw) / 2 : -s.w / 2, -s.h / 2); c.restore();
}
const grad = (c, x0, x1, cols) => { const g = c.createLinearGradient(x0, 0, x1, 0); cols.forEach((cc, i) => g.addColorStop(i / (cols.length - 1), cc)); return g; };
const vgrad = (c, y0, y1, cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((cc, i) => g.addColorStop(i / (cols.length - 1), cc)); return g; };
// ---- 1人ぶんの段
function lane(c, t, D, i) {
  const L = D.lanes[i], y = LY[i], p = t - TL.s2 - i * TL.laneStep; if (p <= 0) return;
  const ox = (i % 2 ? 1 : -1) * (1 - eo(p * 2.8)) * 1150, st = t - TL.stamp[L.slot], k3 = cl((t - TL.s3) / .15), a2 = 1 - k3, a3 = cl((t - TL.s3 - .15) / .25);
  const bt = t - TL.best, lead = st > 0 && L.rank == 1, top = bt > 0 && L.best, x0 = LX + 165, x1 = LX + LW - 40;
  c.save(); c.translate(ox, 0);
  // 板
  c.fillStyle = 'rgba(8,8,11,.86)'; c.fillRect(LX, y - LH / 2, LW, LH); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(LX, y - LH / 2, LW, 2); c.fillRect(LX, y + LH / 2 - 2, LW, 2);
  const glowA = k3 < 1 ? (lead ? cl(st * 4) * (1 - k3) : 0) : top ? cl(bt * 4) : 0;
  if (glowA > 0) { c.save(); c.globalAlpha *= glowA; c.shadowColor = 'rgba(255,190,70,.9)'; c.shadowBlur = 34; c.strokeStyle = '#f3c765'; c.lineWidth = 5; c.strokeRect(LX + 2, y - LH / 2 + 2, LW - 4, LH - 4); c.restore(); }
  // 左の札。順位が決まるまでは「？」
  const bw = 130;
  if (st <= 0) { c.fillStyle = '#24262b'; c.fillRect(LX, y - LH / 2, bw, LH); put(c, T('?', 'b', 120, { fill: 'rgba(255,255,255,.3)' }), LX + bw / 2, y + 4, { a: p * 4 }); }
  else {
    c.fillStyle = vgrad(c, y - LH / 2, y + LH / 2, MEDAL[L.rank] || MEDAL[3]); c.fillRect(LX, y - LH / 2, bw, LH);
    const k = mix(1.9, 1, eb(st * 4)); put(c, T(String(L.rank), 'b', 150, { fill: '#17120a' }), LX + bw / 2, y - 12, { k }); put(c, T('位', 's', 34, { fill: '#17120a' }), LX + bw / 2, y + 84, { a: st * 6 });
  }
  // 現在の順位: 名前、的中数、点数、のびるバー
  if (a2 > 0) {
    const q = sm((t - TL.race[0]) / (TL.race[1] - TL.race[0])), cur = Math.min(L.points, D.max * q), done = cur >= L.points - 1e-6 && q > 0;
    c.save(); c.globalAlpha *= a2;
    put(c, T(L.name, 's', 92, { maxW: 470, sh: 1 }), x0, y - 72, { align: 'left', a: (p - .1) * 5 });
    const n = T(L.note, 's', 32, { wt: 700, fill: '#c9ccd3' }); put(c, n, x0 + 2, y + 6, { align: 'left', a: (t - TL.race[1] - .1) * 5 });
    if (L.tb) put(c, T(L.tb, 's', 32, { wt: 700, fill: GOLD }), x0 + 2 + n.tw + 22, y + 6, { align: 'left', a: (t - TL.race[1] - .25) * 5 });
    const num = T(String(Math.floor(cur + 1e-6)), 'b', 150, lead ? { grad: GOLDG, glow: 16 } : {}), pk = done && !lead ? 1 + .12 * Math.max(0, 1 - (t - (TL.race[0] + (TL.race[1] - TL.race[0]) * L.at)) * 5) : lead ? 1 + .14 * Math.max(0, 1 - st * 4) : 1;
    put(c, num, x1 - 78, y - 44, { align: 'right', a: (p - .25) * 5, k: pk }); put(c, T('点', 'm', 58), x1 - 36, y - 16, { a: (p - .3) * 5 });
    const bw2 = x1 - x0, by = y + 64, bh = 34; c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(x0, by, bw2, bh);
    const w = bw2 * cur / D.scale; if (w > 0) { c.fillStyle = st > 0 ? grad(c, x0, x0 + w, (MEDAL[L.rank] || MEDAL[3]).slice().reverse()) : grad(c, x0, x0 + w, ['#8f97a6', '#ffffff']); c.fillRect(x0, by, w, bh); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(x0 + w - 4, by - 5, 4, bh + 10); }
    c.restore();
  }
  // 優勝の目: 残り試合の勝ち負けのうち、優勝できるのは何通りか。優勝に届かない人は「0通り」と出さず、届く順位の目（銀）か、残りでとれる点を出す
  if (a3 > 0) {
    const A = L.alt, none = A && A.kind == 'none', silver = A && A.kind == 'rank', cnt = none ? A.gain : silver ? A.count : L.count;
    const q = cl((t - TL.cell[0]) / (TL.cell[1] - TL.cell[0])), lit = cnt * (1 - Math.pow(1 - q, 1.6)), shown = Math.round(lit);
    c.save(); c.globalAlpha *= a3;
    put(c, T(L.name, 's', 68, { maxW: 320, sh: 1 }), x0, y - 70, { align: 'left' });
    const n = D.total, bw2 = x1 - x0, by = y + 62, bh = 40;
    if (none) {
      const unit = T('点', 'm', 58), num = T('+' + shown, 'b', 170, { fill: '#f1f3f6' }), ux = x1 - unit.tw;
      put(c, unit, ux, y - 16, { align: 'left' }); put(c, num, ux - 14, y - 48, { align: 'right' }); put(c, T('最大あと', 's', 36, { wt: 700, fill: '#d4d7de' }), ux - 14 - num.tw - 18, y - 16, { align: 'right' });
      put(c, T(`残り${A.left}試合を全部当てた場合`, 's', 32, { wt: 700, fill: '#c9ccd3' }), x1, by + bh / 2, { align: 'right' });
    } else {
      const tot = T('/ ' + D.total, 'b', 84, { fill: '#e6e8ec' }), unit = T('通り', 's', 36, { wt: 700, fill: '#d4d7de' }), ux = x1 - unit.tw, tx = ux - 16 - tot.tw;
      put(c, T(String(shown), 'b', 170, silver ? { grad: SILVG, sh: 1 } : { grad: GOLDG, glow: 14 }), tx - 20, y - 48, { align: 'right' }); put(c, tot, tx, y - 24, { align: 'left' }); put(c, unit, ux, y - 16, { align: 'left' });
      const lc = silver ? ['#ffffff', '#c3cad6', '#7d8696'] : ['#ffe08a', '#f0ab22', '#b97a14'];
      if (n <= 64) { const gap = n > 32 ? 2 : 4, cw = (bw2 - gap * (n - 1)) / n; for (let j = 0; j < n; j++) { const on = j < lit, fresh = on && j >= lit - 1 && q < 1; c.fillStyle = fresh ? '#fff' : on ? vgrad(c, by, by + bh, lc) : 'rgba(255,255,255,.13)'; c.fillRect(x0 + j * (cw + gap), by, cw, bh); } }
      else { c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(x0, by, bw2, bh); c.fillStyle = grad(c, x0, x0 + bw2, silver ? ['#7d8696', '#ffffff'] : ['#b97a14', '#ffd766']); c.fillRect(x0, by, bw2 * lit / n, bh); }
    }
    if (A) { const tg = T(none ? '意地を見せろ' : A.label, 's', 30, { fill: '#17120a' }), tw = tg.tw + 40; c.save(); c.translate(x0 + tw / 2, y + 8); c.fillStyle = vgrad(c, -24, 24, MEDAL[none ? 3 : 2]); rr(c, -tw / 2, -24, tw, 48, 8); c.fill(); put(c, tg, 0, 0); c.restore(); }
    else if (top) { const tg = T('最有力', 's', 30, { fill: '#17120a' }), tw = tg.tw + 40, k = mix(1.6, 1, eb(bt * 4)); c.save(); c.translate(x0 + tw / 2, y + 8); c.scale(k, k); c.fillStyle = vgrad(c, -24, 24, MEDAL[1]); rr(c, -tw / 2, -24, tw, 48, 8); c.fill(); put(c, tg, 0, 0); c.restore(); }
    c.restore();
  }
  // 順位が決まった瞬間の光
  if (st > 0 && st < .4) { c.fillStyle = `rgba(255,255,255,${(1 - st / .4) * (L.rank == 1 ? .75 : .45)})`; c.fillRect(LX, y - LH / 2, LW, LH); }
  if (bt > 0 && bt < .35 && L.best && k3 >= 1) { c.fillStyle = `rgba(255,244,214,${(1 - bt / .35) * .5})`; c.fillRect(LX, y - LH / 2, LW, LH); }
  c.restore();
}
function pill(c, t, D) { // 見出しの下の札: 「第9試合 終了時点」から「残り5試合」へ
  const p = t - TL.pill; if (p <= 0) return; const f = (t - TL.s3) / .3, s = T(f < .5 ? D.at : D.left, 's', 40, {}), w = s.tw + 76, sy = f > 0 && f < 1 ? Math.abs(1 - 2 * f) : 1, k = mix(1.5, 1, eb(p * 4));
  c.save(); c.translate(W / 2, 352); c.scale(k, k * Math.max(.02, sy)); c.globalAlpha *= cl(p * 6); c.fillStyle = '#e10012'; rr(c, -w / 2, -34, w, 68, 8); c.fill(); put(c, s, 0, 1); c.restore();
}
export function drawOverlay(c, t, D) {
  if (!live(t)) return; const sh = shake(t), out = cl((t - TL.out) / .2);
  c.save(); c.translate(W / 2, H / 2); c.scale(sh.zoom, sh.zoom); c.translate(-W / 2 - sh.x * W, -H / 2 - sh.y * H); c.globalAlpha = 1 - out; c.translate(0, out * 60);
  pill(c, t, D); for (let i = 0; i < D.lanes.length; i++) lane(c, t, D, i);
  const e = t - TL.s3 - .35; if (e > 0) D.explain.forEach((s, j) => put(c, T(s, 's', 40, { wt: 700, fill: '#e8eaee', sh: 1, maxW: 960 }), W / 2, 1552 + j * 62, { a: (e - j * .12) * 4 }));
  c.restore();
}
// 重ねる文字がある時間帯かどうか。ない間は、アプリは描き直しを休む
export const live = t => t >= TL.pill && t < TL.s4;
export function warm(D) {
  const x = mk(18, 32).getContext('2d'); let t = TL.pill; x.scale(18 / W, 18 / W);
  return (ms = 8) => { const e = performance.now() + ms; while (t < TL.s4 && performance.now() < e) { try { drawOverlay(x, t, D); } catch {} t += 1 / 30; } return t >= TL.s4; };
}
// 第n試合までの結果だけで順位を出し、残り試合の勝ち負けをすべて試して、それぞれが優勝（同点1位を含む）できる数を数える
export function makeData({ members, bouts, picks, results, weights, ranking, n }) {
  const liveB = bouts.filter(x => !x.cancelled), head = liveB.slice(0, n), rest = liveB.slice(n), res = {};
  for (const x of head) if (results[x.id]) res[x.id] = results[x.id];
  const rows = ranking(members, bouts, picks, res, weights), by = Object.fromEntries(rows.map(r => [r.id, r]));
  const tieOn = bouts.some(x => !x.cancelled && x.tie && res[x.id]), total = 2 ** rest.length, M = members.length, ids = f => Object.fromEntries(members.map(m => [m.id, f()]));
  const le = ids(() => new Array(M + 2).fill(0)), reach = ids(() => M), mx = ids(() => 0); // le[k]=k位以上になる通り数、reach=届く最高の順位、mx=とれる最大の点
  for (let b = 0; b < total; b++) {
    const r2 = { ...res }; rest.forEach((x, j) => { r2[x.id] = { winner: b >> j & 1 ? 'red' : 'blue' }; });
    for (const r of ranking(members, bouts, picks, r2, weights)) { for (let k = r.rank; k <= M; k++) le[r.id][k]++; if (r.rank < reach[r.id]) reach[r.id] = r.rank; if (r.points > mx[r.id]) mx[r.id] = r.points; }
  }
  const count = ids(() => 0); for (const m of members) count[m.id] = le[m.id][1];
  // 優勝に届かない人: 届く順位があればその目（例「逆転2位の目」）、最下位しかなければ残りでとれる点
  const alt = r => { if (count[r.id] > 0) return null; const b = reach[r.id]; return b < M ? { kind: 'rank', rank: b, count: le[r.id][b], label: r.rank > b ? `逆転${b}位の目` : `${b}位の目` } : { kind: 'none', gain: mx[r.id] - r.points, left: rest.length }; };
  const max = Math.max(1, ...rows.map(r => r.points)), cmax = Math.max(...members.map(m => count[m.id])), same = members.every(m => count[m.id] === cmax);
  const lanes = members.map(m => { const r = by[m.id]; return { name: r.name, points: r.points, rank: r.rank, slot: 2 - rows.filter(o => o.rank < r.rank).length, at: r.points / max, note: `${r.hits}試合的中`, tb: tieOn && rows.some(o => o !== r && o.points === r.points) ? `同点決着 +${r.tie}` : '', count: count[m.id], best: !same && count[m.id] === cmax, alt: alt(r) }; });
  const last = head[head.length - 1], at = `${last && last.label ? last.label : head.length + '試合'} 終了時点`;
  const explain = [`残り${rest.length}試合の勝ち負けは、全部で${total}通り。`, 'そのうち、優勝（同点1位を含む）になるのは何通りか。'], sv = lanes.find(l => l.alt && l.alt.kind == 'rank');
  if (sv) explain.push(`銀の数字は、${sv.alt.rank}位以上になる通り数。`);
  return { lanes, max, scale: max * 1.08, total, at, left: `残り${rest.length}試合`, explain };
}
