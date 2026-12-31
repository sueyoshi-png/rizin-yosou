// エンディングの時間割と、動画の上に重ねる文字（勝者・順位・点数・名前）。アプリと動画づくりの両方で使う
// 途中経過の仕組みがない古い版のアプリ（15:49〜17:58に開いた画面）から読まれたときは、ページを読み直して新しい版に切り替える。2回読み直しても古いままなら、そのまま流す
try { const u = import.meta.url; if (/[?&]v=(1798699664|1798706631)(?!\d)/.test(u) || /\/ending\.js\?r=\d+$/.test(u)) { const n = +(sessionStorage.getItem('end-reload') || 0); if (n < 2) { sessionStorage.setItem('end-reload', n + 1); location.reload(); } } } catch {}
export const W = 1080, H = 1920;
export const TL = { gong: [.25, .47, .69], dark: 1.05, title: 1.45, s2: 3.3, row0: 3.55, rowStep: .3, s2out: 8.3, s3: 8.5, slot: [8.5, 11.6], land: .32, label: .55, name: .72, roll: .72, lock: 1.6, note: 1.8, exit: 2.85, black: 14.7, s4: 15.6, reveal: 16.3, caption: 17.9, s4out: 20.2, s5: 20.4, wipe: 22.1, end: 22.6 };
// 画面が揺れる瞬間。板に文字が載っている間は揺らさない（文字と板がずれて見えるため）
export const HITS = [[.25, .9], [.47, .8], [.69, .8], [TL.title, 1.6], [TL.slot[0] + TL.land, 1.2], [TL.slot[1] + TL.land, 1.2], [TL.s4, .8], [TL.reveal, 2], [TL.s5 + .15, 1]];
export const GLYPHS = { m: '第位点同時優勝笑って年を越すのは、この漢たちだ。0123456789人が該当なし+ ', a: '同時優勝', b: ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ' };
const rnd = n => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const eo = x => 1 - Math.pow(1 - cl(x), 4), eb = x => { x = cl(x); const c = 2.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const GOLD = '#ecc477', METAL = ['#ffffff', '#ffffff', '#f1f3f6', '#b9c0cc'], GOLDG = ['#fff6cf', '#ffd766', '#f0ab22', '#9a6210'];
const FONT = { m: 'EndMincho,"Hiragino Mincho ProN","Yu Mincho",serif', b: 'EndBebas,"Arial Narrow",sans-serif', a: 'EndAntique,EndMincho,"Hiragino Mincho ProN",serif', s: 'EndSans,"Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif' };
// 画面の揺れ。動画と同じ式で文字も揺らす
export function shake(t) {
  let h = 0; for (const [a, v] of HITS) if (t >= a - 1e-6) h = Math.max(h, v * Math.exp(-(t - a) * 7.5));
  const fr = Math.floor(t * 30 + 1e-6); return { h, x: (rnd(fr) - .5) * h * .045, y: (rnd(fr + 500) - .5) * h * .035, zoom: 1 + h * .045 };
}
// 順位の板の動き（px）。鎖で落ちてきて、はねて止まり、最後に外れて落ちる
export function plate(u) {
  const L = TL.land, E = TL.exit; let y, rot = 0;
  if (u < L) y = -2300 * (1 - (u / L) ** 2); else { const v = u - L; y = 40 * Math.exp(-9 * v) * Math.sin(22 * v); }
  if (u > E) { const k = (u - E) / .25; y += 2600 * k * k; rot = .3 * k * k; }
  return { y, rot, s: 1 + .012 * cl(u - L, 0, 9) };
}
// ---- 文字は1回だけ描いて使い回す
const cache = new Map(); let tmp;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }; // 角の丸い四角（古い端末ではふつうの四角）
function T(str, f, size, o = {}) {
  const key = [str, f, size, o.grad, o.fill, o.maxW, o.glow, o.stroke, o.wt, o.sh, o.ex, o.rim].join('|'); let s = cache.get(key); if (s) return s;
  const font = z => `${o.wt || (f == 's' ? 900 : 400)} ${z}px ${FONT[f]}`, m = mk(8, 8).getContext('2d');
  m.font = font(size); let w = m.measureText(str).width, z = size; if (o.maxW && w > o.maxW) { z = size * o.maxW / w; w = o.maxW; }
  const pad = Math.ceil((o.glow || 0) * 2.2 + (o.stroke || 0) + (o.sh ? 24 : 0) + (o.ex || 0) + z * .14), cw = Math.ceil(w + pad * 2), ch = Math.ceil(z * 1.32 + pad * 2), c = mk(cw, ch), x = c.getContext('2d');
  x.font = font(z); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  let fs = o.fill || '#fff'; if (o.grad) { const g = x.createLinearGradient(0, ch / 2 - z * .46, 0, ch / 2 + z * .46); o.grad.forEach((cc, i) => g.addColorStop(i / (o.grad.length - 1), cc)); fs = g; }
  const cx = cw / 2, cy = ch / 2 + z * .02;
  if (o.glow) { x.shadowColor = o.glowC || 'rgba(255,190,70,.95)'; x.shadowBlur = o.glow; x.fillStyle = '#fff'; x.fillText(str, cx, cy); x.shadowBlur = 0; }
  if (o.sh) { x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 16; x.shadowOffsetY = 6; x.fillStyle = '#000'; x.fillText(str, cx, cy); x.shadowBlur = 0; x.shadowOffsetY = 0; x.shadowColor = 'transparent'; }
  if (o.ex) for (let i = o.ex; i > 0; i--) { const d = i / o.ex; x.fillStyle = x.strokeStyle = i == o.ex ? 'rgba(0,0,0,.6)' : `rgb(${Math.round(150 - 90 * d)},${Math.round(84 - 56 * d)},${Math.round(14 - 8 * d)})`; x.lineWidth = o.stroke || 1; x.strokeText(str, cx + i * .35, cy + i); x.fillText(str, cx + i * .35, cy + i); } // 厚み
  if (o.stroke) { x.strokeStyle = o.strokeC || 'rgba(0,0,0,.85)'; x.lineWidth = o.stroke; x.strokeText(str, cx, cy); }
  x.fillStyle = fs; x.fillText(str, cx, cy);
  if (o.rim) { // 上のふちに当たる光。文字の形から、少し下へずらした同じ形を引いて作る
    const r = mk(cw, ch), y = r.getContext('2d'); y.font = x.font; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillStyle = '#fffbe6'; y.fillText(str, cx, cy); y.globalCompositeOperation = 'destination-out'; y.fillText(str, cx + o.rim * .3, cy + o.rim);
    x.save(); x.globalAlpha = .85; x.drawImage(r, 0, 0); x.restore();
  }
  s = { c, w: cw, h: ch, tw: w, z }; cache.set(key, s); return s;
}
function put(c, s, x, y, o = {}) {
  const a = o.a ?? 1; if (a <= 0) return; c.save(); c.globalAlpha *= cl(a); c.translate(x, y); if (o.rot) c.rotate(o.rot); const k = o.k ?? 1; c.scale(k * (o.sx || 1), k * (o.sy || 1));
  c.drawImage(s.c, o.align == 'left' ? -(s.w - s.tw) / 2 : o.align == 'right' ? -s.w + (s.w - s.tw) / 2 : -s.w / 2, -s.h / 2); c.restore();
}
function shine(c, s, x, y, k, ph) { // 文字の上を走る光
  if (ph <= 0 || ph >= 1) return; if (!tmp) tmp = mk(8, 8); if (tmp.width < s.w || tmp.height < s.h) { tmp.width = Math.max(tmp.width, s.w); tmp.height = Math.max(tmp.height, s.h); }
  const x2 = tmp.getContext('2d'); x2.globalCompositeOperation = 'source-over'; x2.clearRect(0, 0, tmp.width, tmp.height); x2.drawImage(s.c, 0, 0); x2.globalCompositeOperation = 'source-in';
  const px = mix(-s.w * .3, s.w * 1.3, ph), g = x2.createLinearGradient(px - 150, 0, px + 150, 60); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x2.fillStyle = g; x2.fillRect(0, 0, s.w, s.h);
  c.save(); c.translate(x, y); c.scale(k, k); c.drawImage(tmp, 0, 0, s.w, s.h, -s.w / 2, -s.h / 2, s.w, s.h); c.restore();
}
// ---- 全14試合の振り返り
function recap(c, t, D) {
  const out = cl((t - TL.s2out) / .2); if (out >= 1) return; c.save(); c.globalAlpha = 1 - out; c.translate(-out * 90, 0);
  D.rows.forEach((r, i) => {
    const p = t - TL.row0 - i * TL.rowStep; if (p <= 0) return;
    const y = 392 + i * 94, e = eo(p * 5), col = r.corner == 'red' ? '#e10012' : r.corner == 'blue' ? '#1d5fd0' : '#4d5057';
    c.fillStyle = 'rgba(8,8,11,.82)'; c.fillRect(70, y - 42, 940 * e, 84); c.fillStyle = col; c.fillRect(70, y - 42, Math.min(84, 940 * e), 84);
    c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(70, y + 40, 940 * e, 2);
    const nk = mix(1.7, 1, eo(p * 6));
    if (r.tie) { put(c, T(r.no, 'b', 46), 112, y - 9, { a: p * 8, k: nk }); put(c, T('同点用', 's', 17, { wt: 700 }), 112, y + 25, { a: (p - .1) * 8 }); }
    else put(c, T(r.no, 'b', 58), 112, y + 3, { a: p * 8, k: nk });
    put(c, T(r.name, 's', 46, { maxW: 528, fill: r.kind == 'win' ? '#fff' : '#9a9da4' }), 182 + (1 - eo((p - .05) * 5)) * 70, y - 1, { align: 'left', a: (p - .05) * 7 });
    r.hits.forEach((h, j) => {
      const q = p - .14 - j * .05; if (q <= 0) return; const x = 762 + j * 86, k = h ? eb(q * 5) : eo(q * 6);
      c.save(); c.translate(x, y); c.scale(k, k); c.beginPath(); c.arc(0, 0, 31, 0, 7);
      if (h) { c.fillStyle = GOLD; c.fill(); } else { c.strokeStyle = 'rgba(255,255,255,.26)'; c.lineWidth = 3; c.stroke(); } c.restore();
      put(c, T(D.init[j], 's', 30, { fill: h ? '#17130a' : 'rgba(255,255,255,.38)' }), x, y, { k });
    });
    const f = 1 - p * 3.5; if (f > 0) { c.fillStyle = `rgba(255,255,255,${f * .85})`; c.fillRect(70, y - 42, 940 * e, 84); }
  });
  const sw = (t - TL.row0 - D.rows.length * TL.rowStep - .05) / .5; // 出そろったら、光が上から下へ走る
  if (sw > 0 && sw < 1) { const y0 = 350, y1 = 392 + (D.rows.length - 1) * 94 + 42, y = mix(y0 - 160, y1, sw), g = c.createLinearGradient(0, y, 0, y + 160); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.7, 'rgba(255,244,214,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.save(); c.beginPath(); c.rect(70, y0, 940, y1 - y0); c.clip(); c.fillStyle = g; c.fillRect(70, y, 940, 160); c.restore(); }
  put(c, T(D.legend, 's', 27, { wt: 700, fill: '#d4d7de', maxW: 920 }), W / 2, 1716, { a: (t - TL.row0 - .3) * 3 });
  c.restore();
}
// ---- 順位の板に載せる文字
function slot(c, u, s) {
  if (!s) return; const m = plate(u), Y0 = 380; c.save(); c.translate(W / 2, 940); c.scale(m.s, m.s); c.translate(0, m.y); c.rotate(m.rot); c.translate(-W / 2, -940);
  const lab = u - TL.label, nm = u - TL.name, v = cl((u - TL.roll) / (TL.lock - TL.roll)), lk = u - TL.lock, rank = s.type == 'rank', cy = Y0 + 750;
  if (lab > 0) {
    const k = eb(lab * 5); c.save(); c.translate(W / 2, Y0 + 162); c.scale(k, k);
    put(c, T('第', 'm', 88, { fill: GOLD }), -142, 6, { a: lab * 9 }); put(c, T(String(s.no), 'b', 190, { grad: METAL }), 0, 8, { a: lab * 9 }); put(c, T('位', 'm', 88, { fill: GOLD }), 142, 6, { a: lab * 9 }); c.restore();
    if (s.same && lk > .1) { const q = lk - .1, k2 = mix(1.6, 1, eo(q * 6)); c.save(); c.translate(W / 2 + 318, Y0 + 124); c.scale(k2, k2); c.globalAlpha *= cl(q * 8); c.fillStyle = '#e10012'; rr(c, -66, -28, 132, 56, 8); c.fill(); c.restore(); put(c, T('同点', 's', 34), W / 2 + 318, Y0 + 124, { a: q * 8, k: k2 }); }
  }
  if (nm > 0 && lk < 0) { // 名前と点数は一緒に回り、同時に止まる
    const pos = 13 * (1 - v) ** 1.6, fl = Math.floor(pos), N = s.reel.length, fin = rank ? [Math.floor(s.points / 10) % 10, s.points % 10] : [0, 0]; c.save(); c.beginPath(); c.rect(100, Y0 + 298, 880, 272); c.clip();
    for (const kk of [fl, fl + 1]) put(c, T(s.reel[kk % N], 's', 172, { maxW: 770, grad: METAL, sh: 1 }), W / 2, Y0 + 432 + (kk - pos) * 290, { a: cl(nm * 8) * (v < .8 || !rank ? .62 : 1), sy: v < .8 ? 1.16 : 1 });
    c.restore(); c.save(); c.beginPath(); c.rect(232, Y0 + 610, 616, 280); c.clip();
    fin.forEach((f, j) => {
      const dp = f - (10 + 7 * j) * (1 - cl(v * (j ? 1 : 1.15))) ** 2.2, fd = Math.floor(dp), fast = v < .7;
      for (const kk of [fd, fd + 1]) put(c, T(String(((kk % 10) + 10) % 10), 'b', 300, { grad: METAL }), 444 + j * 124, cy + 8 + (dp - kk) * 262, { a: cl(nm * 6) * (fast ? .7 : 1), sy: fast ? 1.22 : 1 });
    });
    c.restore();
  } else if (lk >= 0) {
    const f = 1 - lk * 4, k = mix(1.2, 1, eb(lk * 6));
    if (rank) { // 止まった: 名前、点数、的中数
      const sp = T(s.name, 's', 172, { maxW: 770, grad: METAL, sh: 1 }); put(c, sp, W / 2, Y0 + 432, { k }); shine(c, sp, W / 2, Y0 + 432, k, lk / .45);
      [Math.floor(s.points / 10) % 10, s.points % 10].forEach((d, j) => put(c, T(String(d), 'b', 300, { grad: GOLDG }), 444 + j * 124, cy + 8, { a: !j && !d ? .22 : 1, k }));
      put(c, T('点', 'm', 104, { fill: '#fff' }), 684, cy + 62, { a: lk * 8, k: mix(1.5, 1, eo(lk * 6)) });
      const nt = u - TL.note;
      if (nt > 0) {
        const a = T(s.note, 's', 42, { wt: 700, fill: '#e3e6ec' }), b = s.tb ? T(s.tb, 's', 42, { wt: 700, fill: GOLD }) : null, tw = a.tw + (b ? b.tw + 36 : 0), y = Y0 + 958 + (1 - eo(nt * 5)) * 20;
        put(c, a, W / 2 - tw / 2, y, { align: 'left', a: nt * 6 }); if (b) put(c, b, W / 2 + tw / 2, y, { align: 'right', a: (nt - .12) * 6 });
      }
    } else { // この順位は誰もいない（上が同点）
      const sp = T(s.big, 'm', 200, { maxW: 760, grad: GOLDG, sh: 1 }); put(c, sp, W / 2, Y0 + 432, { k }); shine(c, sp, W / 2, Y0 + 432, k, lk / .45);
      put(c, T(s.small, 'm', 104, { maxW: 540 }), W / 2, cy + 4 + (1 - eo(lk * 4)) * 26, { a: lk * 6 });
    }
    if (f > 0) { c.fillStyle = `rgba(255,240,200,${f * .55})`; rr(c, 230, Y0 + 606, 620, 288, 14); c.fill(); }
  }
  c.restore();
}
function champ(c, t, D) {
  const p = t - TL.reveal, out = cl((t - TL.s4out) / .2), n = D.champs.length; if (p <= 0 || out >= 1) return; c.save(); c.globalAlpha = 1 - out;
  const ly = [1128, 1086, 1060][n - 1], ny = [[1326], [1244, 1410], [1186, 1318, 1450]][n - 1], nz = [250, 168, 128][n - 1], py = [1520, 1556, 1572][n - 1];
  const lab = T(D.champLabel, 'a', n == 1 ? 146 : 112, { grad: GOLDG, stroke: 12, strokeC: 'rgba(28,10,0,.92)', glow: 22, ex: 7, rim: 2.5 }), lk = mix(2.6, 1, eo(p * 5));
  const lw = eo((p - .15) * 3) * (W / 2 - lab.tw / 2 - 150); c.fillStyle = GOLD; c.globalAlpha = (1 - out) * cl(p * 6); c.fillRect(W / 2 - lab.tw / 2 - 50 - lw, ly - 2, lw, 4); c.fillRect(W / 2 + lab.tw / 2 + 50, ly - 2, lw, 4); c.globalAlpha = 1 - out;
  put(c, lab, W / 2, ly, { k: lk, a: p * 10 });
  D.champs.forEach((r, i) => {
    const q = p - .12 - i * .14; if (q <= 0) return; const s = T(r.name, 's', nz, { maxW: 920, grad: GOLDG, stroke: Math.round(nz * .06), strokeC: 'rgba(26,9,0,.95)', glow: Math.round(nz * .12), glowC: 'rgba(255,170,40,.9)', ex: Math.round(nz * .064), rim: 3 }), k = mix(3.2, 1, eo(q * 4.6)) * (1 + q * .006);
    put(c, s, W / 2, ny[i], { k, a: q * 10 }); shine(c, s, W / 2, ny[i], k, (q - .35) / .7); shine(c, s, W / 2, ny[i], k, (q - 2.0) / .7);
  });
  const q = p - .7 - (n - 1) * .14;
  if (q > 0) {
    const r = D.champs[0], a = T(String(r.points), 'b', 124, { grad: METAL, sh: 1 }), b = T('点', 'm', 66, { sh: 1 }), d = T(r.note + (r.tb ? '　' + r.tb : ''), 's', 40, { wt: 700, fill: '#f1e6c8', sh: 1 }), tw = a.tw + 10 + b.tw + 34 + d.tw; let x = W / 2 - tw / 2; const y = py + (1 - eo(q * 5)) * 24;
    put(c, a, x, y, { align: 'left', a: q * 6 }); x += a.tw + 10; put(c, b, x, y + 10, { align: 'left', a: q * 6 }); x += b.tw + 34; put(c, d, x, y + 12, { align: 'left', a: (q - .1) * 6 });
  }
  const cp = t - TL.caption; if (cp > 0) put(c, T(D.caption, 'm', 60, { maxW: 960, sh: 1 }), W / 2, 1676, { a: Math.min(cp * 3.5, (TL.s4out + .2 - t) * 5), k: 1 + cp * .012 });
  c.restore();
}
export function drawOverlay(c, t, D) {
  const sh = shake(t); c.save(); c.translate(W / 2, H / 2); c.scale(sh.zoom, sh.zoom); c.translate(-W / 2 - sh.x * W, -H / 2 - sh.y * H);
  if (t >= TL.s2 && t < TL.s3) recap(c, t, D);
  else if (t >= TL.s3 && t < TL.black) { // 板が外れて落ちるときは、文字もぶれながら消える
    const i = t < TL.slot[1] ? 0 : 1, u = t - TL.slot[i], k = (u - TL.exit) / .12;
    if (k <= 0) slot(c, u, D.slots[i]); else if (k < 1) for (let j = 0; j < 8; j++) { c.globalAlpha = (1 - k) * .24; slot(c, u - j * .0025, D.slots[i]); }
    c.globalAlpha = 1;
  }
  else if (t >= TL.reveal && t < TL.s5) champ(c, t, D);
  c.restore();
}
// 重ねる文字がある時間帯かどうか。ない間は、アプリは描き直しを休む
export const live = t => (t >= TL.s2 && t < TL.black) || (t >= TL.reveal && t < TL.s5);
// 再生が始まったら、あとで使う文字を先に作っておく（優勝者が出る瞬間などにコマが落ちないように）。
// 返ってきた関数を、true が返るまで少しずつ呼ぶ
export function warm(D) {
  const x = mk(18, 32).getContext('2d'); let t = TL.s2; x.scale(18 / W, 18 / W);
  return (ms = 8) => { const e = performance.now() + ms; while (t < TL.s5 && performance.now() < e) { try { drawOverlay(x, t, D); } catch {} t += 1 / 30; } return t >= TL.s5; };
}
// ---- アプリの結果から、重ねる中身を作る。順位は data.js の ranking() の結果をそのまま使う
export function makeData({ members, bouts, picks, results, weights, rows, score }) {
  const init = members.map(m => [...String(m.name)][0] || '?'), tieOn = bouts.some(x => !x.cancelled && x.tie && results[x.id]);
  const tb = r => (tieOn && rows.some(o => o !== r && o.points === r.points) ? `同点決着 +${r.tie}` : '');
  const recap = bouts.map((x, i) => {
    const r = results[x.id], kind = x.cancelled ? 'cancel' : !r ? 'none' : r.winner == 'red' || r.winner == 'blue' ? 'win' : r.winner;
    return { no: String(i + 1).padStart(2, '0'), kind, corner: kind == 'win' ? r.winner : null, name: kind == 'win' ? x[r.winner] : { cancel: '中止', draw: '引き分け', nc: '無効試合', none: '結果なし' }[kind] || '結果なし', tie: !!x.tie, hits: members.map(m => kind == 'win' && score(x, picks[m.id + '_' + x.id], r, weights[m.id]).hit) };
  });
  const one = r => ({ type: 'rank', no: r.rank, name: r.name, reel: [r.name, ...rows.filter(o => o !== r).map(o => o.name)], points: r.points, note: `${r.hits}試合的中`, tb: tb(r), same: rows.filter(o => o.rank === r.rank).length > 1 });
  const champs = rows.filter(r => r.rank === 1), rest = rows.filter(r => r.rank > 1).reverse();
  // 1位が同点のときは、空いた順位を「該当なし」として見せてから優勝者へ進む
  const none = no => ({ type: 'text', no, big: '該当なし', small: `${champs.length}人が同点`, reel: rows.map(o => o.name) });
  const slots = rest.length >= 2 ? rest.slice(0, 2).map(one) : rest.length == 1 ? [one(rest[0]), none(2)] : [none(3), none(2)];
  return { rows: recap, init, legend: members.map((m, i) => `${init[i]}＝${m.name}`).join('　　'), slots, champs: champs.map(r => ({ name: r.name, points: r.points, note: `${r.hits}試合的中`, tb: tb(r) })), champLabel: champs.length > 1 ? '同時優勝' : '優勝', caption: champs.length > 1 ? '笑って年を越すのは、この漢たちだ。' : '笑って年を越すのは、この漢だ。' };
}
export function texts(D) { // 先に読み込んでおく文字
  return { s: [...new Set(D.rows.map(r => r.name).join('') + D.init.join('') + D.legend + D.slots.map(s => (s.name || '') + (s.note || '') + (s.tb || '')).join('') + D.champs.map(r => r.name + r.note + r.tb).join('') + '同点用試合的中決着+0123456789＝')].join('') };
}
