// 試作モード。通信せず、この画面の中だけで動く。ほか2人の予想は見本。
import { BOUTS, MEMBERS } from './data.js?v=1798680780';
export function createStore(emit) {
  const s = { me: 'm1', names: {}, edits: {}, picks: {}, results: {}, progress: {}, demo: true, closed: false, status: 'ok' };
  const put = (m, id, p) => { s.picks[m + '_' + id] = p; (s.progress[m] ||= {})[id] = p.rev; };
  BOUTS.forEach((x, i) => ['m2', 'm3'].forEach((m, j) => {
    if (m === 'm2' || i < 12) put(m, x.id, { winner: (i * 7 + j * 5) % 3 ? 'red' : 'blue', rev: 0 });
  }));
  s.weights = { m2: { three: ['b14', 'b12'], two: ['b13', 'b11', 'b8'] }, m3: { three: ['b8', 'b5'], two: ['b3'] } };
  s.progress.m2.confirmed = true;
  const view = () => {
    const picks = {};
    for (const k in s.picks) if (s.closed || k.startsWith(s.me + '_')) picks[k] = s.picks[k];
    const weights = s.closed ? s.weights : { [s.me]: s.weights[s.me] };
    emit({ ...s, picks, weights });
  };
  queueMicrotask(view);
  return {
    saveVote: async (picks, w, confirmed) => {
      for (const id in picks) put(s.me, id, picks[id]);
      if (w) s.weights[s.me] = w;
      (s.progress[s.me] ||= {}).confirmed = confirmed;
      view();
    },
    saveResult: async (id, r) => { if (r) s.results[id] = { ...r, by: s.me, at: Date.now() }; else delete s.results[id]; view(); },
    saveName: async n => { s.names[s.me] = n; view(); },
    saveBout: async (id, e) => { s.edits[id] = e; view(); },
    setMe: m => { s.me = m; view(); },
    setClosed: c => { s.closed = c; view(); },
    memberIds: MEMBERS.map(m => m.id),
  };
}
