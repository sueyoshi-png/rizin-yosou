// 本番モード。Firestoreの変更を3人の画面へそのまま流す。
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, doc, collection, query, where, onSnapshot, setDoc, deleteDoc, getDoc, writeBatch, serverTimestamp } from 'firebase/firestore';

export function createStore(emit, { config, deadline, token, group, emulator }) {
  const app = initializeApp(config);
  const auth = getAuth(app), db = getFirestore(app);
  if (emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  const s = { me: null, names: {}, edits: {}, picks: {}, weights: {}, results: {}, progress: {}, status: 'loading' };
  const push = () => emit({ ...s });
  const ready = new Set();
  const listen = (key, ref, read) => {
    let stop, timer;
    const start = () => {
      stop = onSnapshot(ref, { includeMetadataChanges: true }, snap => {
        s[key] = Object.fromEntries(snap.docs.map(d => [d.id, read(d.data({ serverTimestamps: 'estimate' }))]));
        if (!snap.metadata.fromCache) ready.add(key);
        s.status = ready.size < 6 ? 'loading' : snap.metadata.fromCache ? 'offline' : snap.metadata.hasPendingWrites ? 'saving' : 'ok';
        push();
      }, () => { s.status = 'offline'; push(); timer = setTimeout(start, 3000); }); // 締切直後の時計のずれもここで再試行
    };
    start();
    return () => { stop && stop(); clearTimeout(timer); };
  };
  const same = x => x;
  (async () => {
    try {
      const { user } = await signInAnonymously(auth);
      const ses = doc(db, 'sessions', user.uid);
      if (token) {
        for (const member of ['m1', 'm2', 'm3']) {
          try { await setDoc(ses, { member, token }); s.me = member; break; } catch (e) { if (e.code !== 'permission-denied') throw e; }
        }
      } else {
        const d = await getDoc(ses);
        if (d.exists()) s.me = d.data().member;
      }
      if (!s.me) { s.status = group ? 'choose' : 'nokey'; return push(); }
      listen('names', collection(db, 'members'), d => d.name);
      listen('edits', collection(db, 'bouts'), same);
      listen('progress', collection(db, 'progress'), same);
      listen('results', collection(db, 'results'), d => ({ ...d, at: d.at?.toMillis?.() }));
      // 予想とポイント配分は、締切までは自分の分だけ読める
      const secret = ['picks', 'weights'].map(k => [k, collection(db, k)]);
      const all = () => secret.forEach(([k, c]) => listen(k, c, same));
      if (Date.now() >= deadline) all();
      else {
        const stops = secret.map(([k, c]) => listen(k, query(c, where('member', '==', s.me)), same));
        const tick = setInterval(() => {
          if (Date.now() < deadline) return;
          clearInterval(tick); stops.forEach(f => f()); all();
        }, 1000);
      }
    } catch (e) { console.error(e); s.status = 'error'; push(); }
  })();
  return {
    // グループ用URL: 選んだ名前をこの端末に結び付ける。次からは選ばずに入れる
    async choose(member) {
      await setDoc(doc(db, 'sessions', auth.currentUser.uid), { member, token: group[+member[1] - 1] });
      location.reload();
    },
    // 予想・ポイント・確定状態をまとめて保存（全部通るか、全部通らないか）
    saveVote(picks, weights, confirmed) {
      const w = writeBatch(db), done = { confirmed };
      for (const [id, p] of Object.entries(picks)) {
        w.set(doc(db, 'picks', s.me + '_' + id), { ...p, member: s.me, bout: id, at: serverTimestamp() });
        done[id] = p.rev;
      }
      if (weights) w.set(doc(db, 'weights', s.me), { ...weights, member: s.me });
      w.set(doc(db, 'progress', s.me), done, { merge: true });
      return w.commit();
    },
    saveResult: (id, r) => (r ? setDoc(doc(db, 'results', id), { ...r, by: s.me, at: serverTimestamp() }) : deleteDoc(doc(db, 'results', id))),
    saveName: name => setDoc(doc(db, 'members', s.me), { name }),
    saveBout: (id, e) => setDoc(doc(db, 'bouts', id), e),
  };
}
