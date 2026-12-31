import { firebaseConfig } from './config.js?v=1798710201';
import { DEADLINE, MEMBERS, LIMITS, mergeBouts, validPick, weightOf, score, ranking } from './data.js?v=1798710201';

const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const TABS = [['pick', '予想'], ['all', 'みんなの予想'], ['result', '結果入力'], ['rank', '順位']];
let choosing = false, chosen = null, tab = 'pick', st = null, store, lastClosed;

const q = new URLSearchParams(location.search), hash = new URLSearchParams(location.hash.slice(1));
const group = hash.get('g')?.split('.'); // グループ用URLに入っている3人分の鍵
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const deadline = local && q.has('deadline') ? +q.get('deadline') : DEADLINE; // テスト用（本番の締切はサーバー側でも守る）
const closed = () => (st?.demo ? st.closed : Date.now() >= deadline);
const bouts = () => mergeBouts(st.edits);
const members = () => MEMBERS.map(m => ({ ...m, name: st.names[m.id] || m.name }));
const pickText = (x, p) => (p ? `<i class="${p.winner}">${esc(x[p.winner])}</i>` : '予想なし');
// 一時保存していない変更。端末にも控えておき、閉じても残す
const drafts = {};
const draft = () => drafts[st.me] ||= (() => { try { return !st.demo && JSON.parse(localStorage.getItem('draft-' + st.me)); } catch { return null; } })() || { picks: {}, weights: null };
const keep = () => { if (!st.demo) try { localStorage.setItem('draft-' + st.me, JSON.stringify(draft())); } catch {} };
const dirty = () => !!(Object.keys(draft().picks).length || draft().weights);
const myPick = x => validPick(x, draft().picks[x.id] || st.picks[st.me + '_' + x.id]);
// 中止の試合に付けたポイントは数えず、ほかの試合へ回せる
const myWeights = () => {
  const w = draft().weights || st.weights[st.me] || {}, live = new Set(bouts().filter(x => !x.cancelled && !x.tie).map(x => x.id));
  return { three: (w.three || []).filter(i => live.has(i)), two: (w.two || []).filter(i => live.has(i)) };
};
const same = (a, b) => JSON.stringify([a?.three, a?.two]) === JSON.stringify([b?.three, b?.two]);
function prune() { // 保存できた分を控えから消す
  if (!st.me) return;
  const d = draft();
  for (const id in d.picks) { const q = st.picks[st.me + '_' + id]; if (q && q.winner === d.picks[id].winner && q.rev === d.picks[id].rev) delete d.picks[id]; }
  if (d.weights && same(d.weights, st.weights[st.me])) d.weights = null;
  keep();
}
const doneCount = m => bouts().filter(x => !x.cancelled && st.progress[m]?.[x.id] === x.rev).length;
const liveCount = () => bouts().filter(x => !x.cancelled).length;
// 確定後に選手が変わると、その人の確定は自然に外れる
const confirmed = m => !!st.progress[m]?.confirmed && doneCount(m) === liveCount();
function saveVote(flag) {
  const picks = { ...draft().picks }, weights = draft().weights && myWeights(), me = st.me;
  return run(store.saveVote(picks, weights, flag).catch(e => {
    const d = drafts[me]; d.picks = { ...picks, ...d.picks }; d.weights ||= weights; keep(); render(); throw e;
  }));
}
const hm = t => t ? new Date(t).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tokyo' }) : '';

function toast(t) {
  $('toast').textContent = t; $('toast').hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => ($('toast').hidden = true), 4000);
}
const run = p => p.then(() => true, e => { console.error(e); toast(e.code === 'permission-denied' ? '保存できませんでした。締切を過ぎていないか確認してください。' : '保存できませんでした。通信を確認して、もう一度押してください。'); });

const btn = (act, id, val, on, text, cls = '', dis = false) =>
  `<button data-act="${act}" data-id="${id}" data-val="${val}" class="${cls}" aria-pressed="${!!on}" ${dis ? 'disabled' : ''}>${text}</button>`;
const head = (x, edit, extra = '') => `<h2>${x.label}${x.cancelled ? '<mark>中止</mark>' : ''}<span>${x.note}</span>${extra}${edit ? `<button data-act="edit" data-id="${x.id}" aria-label="${x.label}の変更">変更</button>` : ''}</h2>`;
const chooser = (act, x, p, dis) => `<div class="vs">${['red', 'blue'].map(c => btn(act + 'W', x.id, c, p?.winner === c, esc(x[c]), c, dis)).join('')}</div>`;

const VIEWS = {
  pick() {
    const c = closed(), w = myWeights(), lock = c || confirmed(st.me);
    return bouts().map(x => {
      const p = myPick(x), dis = lock || x.cancelled, n = weightOf(w, x.id), had = st.picks[st.me + '_' + x.id];
      return `<article id="bout-${x.id}" class="${x.cancelled ? 'off' : lock ? 'lock' : ''}">${head(x, false, had && !p && !dis ? '<em class="need">選手変更</em>' : '')}<div class="line">${chooser('p', x, p, dis)}
        ${x.cancelled ? '' : x.tie ? '<p class="one">1点</p>' : `<div class="pts" role="group" aria-label="当たったときの点数">${[1, 2, 3].map(v => btn('pP', x.id, v, n === v, `${v}点`, '', dis)).join('')}</div>`}
        </div></article>`;
    }).join('');
  },
  all() {
    const c = closed();
    return (c ? '' : '<p id="note" class="hush"><b>投票締切までは、誰の予想も点数も見えません。</b><br>締切を過ぎると、全員分が一斉に表示されます。</p>') +
      bouts().map(x => `<article class="${x.cancelled ? 'off' : ''}">${head(x)}<p class="card">${esc(x.red)} vs ${esc(x.blue)}</p>${members().map(m => {
      const p = validPick(x, st.picks[m.id + '_' + x.id]), r = st.results[x.id], w = weightOf(st.weights[m.id], x.id);
      const got = c && r && !x.cancelled ? score(x, p, r, st.weights[m.id]).points : null;
      return `<div class="row${got ? ' win' : ''}"><b>${esc(m.name)}</b><span>${c ? pickText(x, p) : st.progress[m.id]?.[x.id] === x.rev ? '投票済み' : '–'}</span>${c && p && !x.cancelled ? `<small class="w${w}">${w}点</small>` : '<small></small>'}<output>${got === null ? '' : got ? `+${got}` : '0'}</output></div>`;
    }).join('')}</article>`).join('');
  },
  result() {
    const c = closed();
    return (c ? '' : '<p id="note">投票終了後に入力できます</p>') +
      bouts().map(x => {
        const r = st.results[x.id], dis = !c || x.cancelled;
        const by = r ? `<span class="by">${esc(members().find(m => m.id === r.by)?.name)} ${hm(r.at)}</span>${dis ? '' : `<button data-act="rX" data-id="${x.id}" data-val="" aria-label="${x.label}の結果を取り消す">取消</button>`}` : '';
        return `<article class="${x.cancelled ? 'off' : c ? '' : 'wait'}">${head(x.tie ? { ...x, note: r ? '' : '無効試合でも、勝った選手を選ぶ' } : x, true, by)}<div class="line two">${chooser('r', x, r, dis)}
        <div class="pts">${btn('rW', x.id, 'draw', r?.winner === 'draw', '引分', '', dis)}${btn('rW', x.id, 'nc', r?.winner === 'nc', '無効', '', dis)}</div></div></article>`;
      }).join('');
  },
  rank() {
    const bs = bouts(), live = bs.filter(x => !x.cancelled), n = live.filter(x => st.results[x.id]).length, c = closed();
    const rows = ranking(members(), bs, c ? st.picks : {}, st.results, st.weights);
    const tieOn = live.some(x => x.tie && st.results[x.id]), tied = r => c && tieOn && rows.some(o => o !== r && o.points === r.points);
    const done = bs.filter(x => st.results[x.id] && !x.cancelled).reverse();
    return `<p id="note">結果 ${n} / ${live.length}試合</p>` +
      rows.map(r => `<div class="rank"><b>${n ? r.rank : '–'}</b><strong>${esc(r.name)}<small>${r.hits}試合的中${tied(r) ? `　同点決着 +${r.tie}` : ''}</small></strong><em>${r.points}点</em></div>`).join('') +
      (c && done.length ? `<table><thead><tr><th>試合</th>${members().map(m => `<th>${esc(m.name)}</th>`).join('')}</tr></thead><tbody>${done.map(x => `<tr><td>${x.label}</td>${members().map(m => { const v = score(x, st.picks[m.id + '_' + x.id], st.results[x.id], st.weights[m.id]).points; return `<td>${x.tie ? `(${v})` : v}</td>`; }).join('')}</tr>`).join('')}</tbody></table>` : '') +
      `<button data-act="name">表示名を変える</button>${group ? ' <button data-act="cBack">名前を選び直す</button>' : ''}`;
  },
};

function when() {
  if (!st?.me) return;
  const left = Math.max(0, deadline - Date.now()), t = Math.floor(left / 1000), two = n => String(n).padStart(2, '0');
  const c = closed();
  $('when').innerHTML = c ? '<b class="end">投票終了</b>'
    : [[Math.floor(t / 86400), '日'], [two(Math.floor(t % 86400 / 3600)), '時間'], [two(Math.floor(t % 3600 / 60)), '分'], [two(t % 60), '秒']].map(([n, u]) => `<span><b>${n}</b>${u}</span>`).join('');
  $('when').classList.toggle('hurry', !c && left < 3600e3);
  $('net').textContent = st.status === 'offline' ? '接続を待っています' : '';
  // 保存し忘れたまま締切を迎えないよう、直前に一時保存する
  if (!c && left < 10000 && dirty() && !when.sent) { when.sent = true; saveVote(false); }
  if (lastClosed !== c) { lastClosed = c; render(); }
}
const dots = (n, max) => '<i class="on"></i>'.repeat(n) + '<i></i>'.repeat(Math.max(0, max - n));
function bar() {
  const el = $('bar'), show = tab === 'pick' && !closed();
  el.hidden = !show; if (!show) return;
  const w = myWeights(), rest = bouts().filter(x => !x.cancelled && !myPick(x)).length;
  const spare = w.three.length < LIMITS.three || w.two.length < LIMITS.two, busy = st.status === 'saving';
  // 点数を付けた試合が後から1点固定になると、確定後でも枠が余る
  if (confirmed(st.me)) { el.className = 'fixed'; el.innerHTML = `<div class="in"><strong>投票確定${spare ? '<small>点数を付け直せます</small>' : ''}</strong><button data-act="vUndo">修正する</button></div>`; return; }
  el.className = '';
  el.innerHTML = `<div class="in"><p><span>3点 ${dots(w.three.length, LIMITS.three)}</span><span>2点 ${dots(w.two.length, LIMITS.two)}</span></p>
    <button data-act="vSave" ${dirty() ? '' : 'disabled'}>${dirty() ? '一時保存' : busy ? '保存中' : doneCount(st.me) ? '保存済み' : '一時保存'}</button>
    <button data-act="${rest ? 'vNext' : spare ? 'vPoint' : 'vFix'}" class="go${rest || spare ? '' : ' ready'}">${rest ? `あと${rest}試合` : spare ? '点数を選ぶ' : '投票を確定'}</button></div>`;
}
function render() {
  if (!st) return;
  if (choosing || st.status === 'choose') {
    $('tabs').innerHTML = $('who').innerHTML = ''; $('bar').hidden = true;
    $('main').innerHTML = `<section id="choose"><h2>あなたは？</h2>${MEMBERS.map(m => `<button data-act="cPick" data-val="${m.id}" aria-pressed="${chosen === m.id}">${esc(st.names[m.id] || m.name)}</button>`).join('')}
      <button data-act="cGo" class="go" ${chosen ? '' : 'disabled'}>この名前で入る</button></section>`;
    return;
  }
  if (!st.me || st.status === 'loading') {
    $('main').innerHTML = `<p id="msg">${{ nokey: '届いたURLから開いてください。LINEで届いたリンクをもう一度押すと入れます。', error: '接続できませんでした。通信を確認して、ページを開き直してください。' }[st.status] || '読み込んでいます…'}</p>`;
    return;
  }
  const c = closed(), bs = bouts(), live = bs.filter(x => !x.cancelled), rk = ranking(members(), bs, c ? st.picks : {}, st.results, st.weights);
  $('who').innerHTML = members().map(m => `<div class="${m.id === st.me ? 'me' : ''}"><b>${esc(m.name)}</b>${c
    ? `<strong>${rk.find(r => r.id === m.id).points}</strong><small> 点</small>`
    : confirmed(m.id) ? '<strong class="ok">確定</strong>' : `<strong>${doneCount(m.id)}</strong><small> / ${live.length}</small>`}</div>`).join('');
  $('tabs').innerHTML = TABS.map(([k, t]) => `<button role="tab" data-tab="${k}" aria-selected="${tab === k}">${t}</button>`).join('');
  const f = document.activeElement?.dataset, key = f?.act && [f.act, f.id, f.val];
  $('main').innerHTML = VIEWS[tab]();
  if (key) [...$('main').querySelectorAll('button')].find(b => b.dataset.act === key[0] && b.dataset.id === key[1] && b.dataset.val === key[2])?.focus({ preventScroll: true });
  bar();
  if (st.demo) {
    $('demo').hidden = false;
    $('demoBtns').innerHTML = members().map(m => btn('dMe', '', m.id, st.me === m.id, esc(m.name))).join('') + btn('dClose', '', '', false, st.closed ? '締切前へ' : '締切後へ');
  }
  when();
  if (c && st.status !== 'offline') { openGate(); try { endGate(bs, rk); } catch (e) { console.error(e); } }
}
// 締切後にページを開くと、1台につき1回だけ開封演出を出す。スキップは置かず、動画が流れないときだけ自動で先へ進める
let opening = false;
function openGate() {
  if (opening) return;
  try { if (localStorage.getItem('opened-v2')) return; } catch {}
  opening = true; $('open').hidden = false;
  const v = $('openV'); v.src = './kaifu2.mp4?v=1798710201'; v.preload = 'auto'; v.addEventListener('ended', openEnd); v.addEventListener('error', () => $('openUi').hidden && openEnd());
}
function openEnd() {
  if ($('open').classList.contains('out')) return;
  try { localStorage.setItem('opened-v2', '1'); } catch {}
  $('openV').pause(); $('open').classList.add('out'); setTimeout(() => ($('open').hidden = true), 500);
  tab = 'all'; render(); scrollTo(0, 0);
}
// 全試合の結果がそろい、結果の確認が済んだ合図（results/k1）が入ると、1台につき1回だけエンディングを出す。
// 勝者・順位・点数・名前は動画に入っていない。順位タブと同じ計算（ranking）から作り、動画の上に重ねて描く
const END = { flag: 'k1', key: 'ended-v1', src: './ending.mp4?v=1798710201', mod: './ending.js?v=1798710201', ui: ['全試合終了', '最終結果が出ました。', '結末を見る', '音が出ます（約23秒）'], fonts: [['EndMincho', './end-mincho.woff2?v=1798710201'], ['EndAntique', './end-antique.woff2?v=1798710201'], ['EndBebas', './end-bebas.woff2?v=1798710201'], ['EndSans', './end-sans.woff2?v=1798710201']] };
// 途中経過（12/31 18:15 本人の指示で取りやめ中。on を true にすると戻る）: 第10試合までの結果が入ると、1台につき1回だけ出す。あとから開いた人にも必ず1回出る（エンディングより先）
const MID = { on: false, n: 10, key: 'mid-v1', src: './midway.mp4?v=1798710201', mod: './midway.js?v=1798710201', ui: ['途中経過', '第10試合まで終わりました。', '途中経過を見る', '音が出ます（約13秒）'] };
let fin = null; // { state: 'load'（準備中）| 'ready'（ボタンを押せる）| 'play'（再生中）| 'done'（この結果ではもう流した）, sig, mod }
const endSig = rows => rows.map(r => [r.id, r.rank, r.points, r.tie, r.hits].join()).join('|');
function endFit() { // 動画と文字の枠を、画面に収まる 9:16 にそろえる
  const w = Math.min(innerWidth, innerHeight * 9 / 16), box = $('endBox'), cv = $('endC'), pw = Math.min(fin?.cap || 1080, Math.round(w * (devicePixelRatio || 1)));
  box.style.width = w + 'px'; box.style.height = w * 16 / 9 + 'px';
  if (cv.width !== pw) { cv.width = pw; cv.height = Math.round(pw * 16 / 9); }
}
addEventListener('resize', () => fin && fin.state !== 'done' && endFit());
function endGate(bs, rk) {
  if (fin?.state === 'play') return; // 再生中は、途中で結果が動いても最後まで流す
  const live = bs.filter(x => !x.cancelled), has = x => !!st.results[x.id], get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const mid = MID.on && live.length > MID.n && live.slice(0, MID.n).every(has) && get(MID.key) !== '1';
  const S = mid ? MID : live.length > 0 && live.every(has) && (st.demo || st.results[END.flag]) ? END : null, sig = S === MID ? '1' : endSig(rk); // どれを出すか
  const on = !!S && get(S.key) !== sig && !(opening && !$('open').classList.contains('out'));
  if (fin && fin.state !== 'done' && fin.show !== S) { fin = null; $('end').hidden = true; } // 出すものが替わったら作り直す
  if (fin?.state === 'done') { if (!on || (fin.show === S && fin.sig === sig)) return; fin = null; } // 流したあとで結果が直ったら、もう一度出す
  if (!on) { if (fin) { fin = null; $('end').hidden = true; } return; } // 合図が取り消されたら引っ込める
  if (fin) return;
  const E = fin = { state: 'load', show: S }, b = $('endGo'), v = $('endV'), ui = $('endUi');
  ui.querySelector('h2').textContent = S.ui[0]; ui.querySelector('p').textContent = S.ui[1]; ui.querySelector('small').textContent = S.ui[3];
  $('end').classList.remove('out'); $('end').hidden = false; $('endUi').hidden = false; b.disabled = true; b.textContent = '準備中…'; endFit();
  v.src = S.src; v.preload = 'auto';
  const fonts = Promise.all(END.fonts.map(([n, u]) => new FontFace(n, `url(${u})`, n === 'EndSans' ? { weight: '900' } : {}).load().then(f => document.fonts.add(f)))).catch(e => console.error(e));
  const mod = (async () => { for (let i = 0; ; i++) try { return await import(i ? `${S.mod}${S.mod.includes('?') ? '&' : '?'}r=${i}` : S.mod); } catch (e) { if (i >= 4) throw e; await new Promise(r => setTimeout(r, 3000)); } })();
  const late = new Promise((r, no) => setTimeout(() => no(new Error('ending.js timeout')), 25000)); // 25秒たっても読めないときは、画面をふさがずに引っ込める
  Promise.all([Promise.race([mod, late]), Promise.race([fonts, new Promise(r => setTimeout(r, 8000))])]).then(([m]) => {
    if (fin !== E) return; E.mod = m; E.state = 'ready'; b.disabled = false; b.textContent = S.ui[2];
  }, e => { console.error(e); if (fin === E) { E.state = 'done'; E.sig = sig; $('end').hidden = true; } }); // 読み込めないときは出さず、次に開いたときにもう一度試す
}
function endDone(E, ok) {
  if (fin !== E || E.state !== 'play') return; E.state = 'done';
  // 最後まで流れたら、この結果は見たことにする。流れなかったときは次に開いたときにもう一度出し、2回続けてだめなら出さない
  try { const K = E.show.key, n = ok ? 0 : +(localStorage.getItem(K + '-miss') || 0) + 1; if (ok || n >= 2) localStorage.setItem(K, E.sig); else localStorage.setItem(K + '-miss', n); } catch {}
  const v = $('endV'); v.pause(); $('end').classList.add('out'); setTimeout(() => { if (fin === E) $('end').hidden = true; }, 600);
  tab = 'rank'; render(); scrollTo(0, 0);
}
let editing;
const jump = x => { const y = $('bout-' + x.id).getBoundingClientRect().top + scrollY - 64; scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
const acts = {
  p(id, k, val) {
    const x = bouts().find(b => b.id === id), d = draft();
    if (k === 'W') d.picks[id] = { winner: val, rev: x.rev };
    else {
      const w = myWeights(), key = { 3: 'three', 2: 'two' }[val];
      if (weightOf(w, id) === +val) return;
      if (key && w[key].length >= LIMITS[key]) return toast(`${val}点は${LIMITS[key]}試合まで（${bouts().filter(b => w[key].includes(b.id)).map(b => b.label).join('、')}）`);
      d.weights = { three: w.three.filter(i => i !== id), two: w.two.filter(i => i !== id) };
      if (key) d.weights[key].push(id);
    }
    prune(); render();
  },
  v(id, k) {
    if (k === 'S') saveVote(false).then(ok => ok && toast('一時保存しました'));
    if (k === 'F') saveVote(true).then(ok => ok && toast('投票を確定しました'));
    if (k === 'U') saveVote(false);
    if (k === 'N') jump(bouts().find(x => !x.cancelled && !myPick(x)));
    if (k === 'P') { const w = myWeights(); jump(bouts().find(x => !x.cancelled && !x.tie && weightOf(w, x.id) === 1)); }
  },
  c(id, k, val) {
    if (k === 'P') { chosen = val; render(); }
    if (k === 'B') { choosing = true; chosen = null; render(); scrollTo(0, 0); }
    if (k === 'G') run(store.choose(chosen));
  },
  o() {
    const v = $('openV'); let last = -1, idle = 0; $('openUi').hidden = true;
    v.play().catch(openEnd);
    const w = setInterval(() => { // 10秒進まなければ、止まったとみなして先へ進める
      if ($('open').classList.contains('out')) return clearInterval(w);
      idle = v.currentTime === last ? idle + 1 : 0; last = v.currentTime; if (idle >= 10) openEnd();
    }, 1000);
  },
  e() {
    const E = fin; if (!E || E.state !== 'ready') return;
    const bs = bouts(), ms = members(), rows = ranking(ms, bs, st.picks, st.results, st.weights);
    const v = $('endV'), cv = $('endC'), x = cv.getContext('2d'); let last = -1, idle = 0, D;
    E.state = 'play'; E.sig = E.show === MID ? '1' : endSig(rows); $('endUi').hidden = true;
    try { D = E.mod.makeData({ members: ms, bouts: bs, picks: st.picks, results: st.results, weights: st.weights, rows, score, ranking, n: MID.n }); }
    catch (e) { console.error(e); return endDone(E, false); } // 重ねる文字を作れないときは流さず、順位へ進む
    v.addEventListener('ended', () => endDone(E, true)); v.addEventListener('error', () => endDone(E, false));
    v.play().catch(() => endDone(E, false));
    const step = E.mod.warm?.(D), wu = () => { if (fin === E && E.state === 'play' && !step(8)) setTimeout(wu, 4); }; // 文字が出る前に、使う文字を先に作っておく
    if (step) setTimeout(wu, 60);
    let blank = false, prev = 0, slow = 0;
    const draw = now => { // 動画の今の時刻に合わせて、文字を1コマずつ重ねる
      if (fin !== E || E.state !== 'play') return;
      const t = v.currentTime, on = E.mod.live ? E.mod.live(t) : true;
      // 描くのが追いつかない端末では、文字の枠だけ一度粗くして、動きのなめらかさを優先する
      if (on && prev && now - prev > 40 && !v.paused && ++slow > 14 && !E.cap) { E.cap = 720; endFit(); }
      prev = now;
      if (on || !blank) { // 重ねる文字がない間は描き直さない
        const k = cv.width / E.mod.W; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(k, 0, 0, k, 0, 0);
        if (on) try { E.mod.drawOverlay(x, t, D); } catch (e) { console.error(e); }
        blank = !on;
      }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
    const w = setInterval(() => { // 10秒進まなければ、止まったとみなして順位へ進める
      if (fin !== E || E.state !== 'play') return clearInterval(w);
      if (document.visibilityState !== 'visible') return;
      if (v.paused && !v.ended) v.play().catch(() => {});
      idle = v.currentTime === last ? idle + 1 : 0; last = v.currentTime; if (idle >= 10) endDone(E, false);
    }, 1000);
  },
  r(id, k, val) { run(store.saveResult(id, k === 'X' ? null : { winner: val })); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const { act, id, val } = b.dataset;
  if (b.dataset.tab) { tab = b.dataset.tab; render(); scrollTo(0, Math.min(scrollY, document.querySelector('nav').offsetTop)); }
  else if ('close' in b.dataset) b.closest('dialog').close();
  else if (act === 'dMe') store.setMe(val);
  else if (act === 'dClose') store.setClosed(!st.closed);
  else if (act === 'name') { $('nameIn').value = members().find(m => m.id === st.me).name; $('dlgName').showModal(); }
  else if (act === 'edit') {
    editing = bouts().find(x => x.id === id);
    $('boutTitle').textContent = `${editing.label}の変更`; $('boutNames').hidden = closed();
    $('redIn').value = editing.red; $('blueIn').value = editing.blue; $('cancelIn').checked = editing.cancelled;
    $('dlgBout').showModal();
  } else if (act) acts[act[0]](id, act[1], val);
});
$('dlgName').addEventListener('submit', e => { const n = $('nameIn').value.trim(); if (e.submitter?.value === 'ok' && n) run(store.saveName(n)); });
$('dlgBout').addEventListener('submit', e => {
  if (e.submitter?.value !== 'ok') return;
  const old = st.edits[editing.id] || { red: '', blue: '', rev: 0 };
  const red = $('redIn').value.trim() || editing.red, blue = $('blueIn').value.trim() || editing.blue;
  const moved = !closed() && (red !== editing.red || blue !== editing.blue);
  run(store.saveBout(editing.id, { red: moved ? red : old.red, blue: moved ? blue : old.blue, rev: old.rev + (moved ? 1 : 0), cancelled: $('cancelIn').checked }));
});

const emit = s => { st = s; prune(); render(); };
const emulator = local && q.has('emu');
// Firebaseで公開したときは、接続設定をFirebase自身から受け取る
const hosted = /\.(web\.app|firebaseapp\.com)$/.test(location.hostname);
const config = firebaseConfig || (hosted ? await fetch('/__/firebase/init.json').then(r => r.json()) : null);
if (config || emulator) {
  const { createStore } = await import('./store-firebase.js?v=1798710201');
  store = createStore(emit, { config: config || { projectId: 'demo-yosou', apiKey: 'demo' }, deadline, token: hash.get('k'), group, emulator });
} else store = (await import('./store-demo.js?v=1798710201')).createStore(emit);
setInterval(when, 1000);
