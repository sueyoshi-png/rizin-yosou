// 結果の入力。 node result.mjs            … 今の結果と順位を見る
//              node result.mjs b1=red …  … 未入力の試合だけ書く（red/blue/draw/nc）
import { initializeApp } from 'firebase/app'; import { getAuth, signInAnonymously, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, doc, setDoc, getDocs, collection, runTransaction, serverTimestamp } from 'firebase/firestore/lite'; import fs from 'node:fs';
import { firebaseConfig } from './live-config.mjs'; import { MEMBERS, mergeBouts, ranking } from '../public/data.js';
const dir = process.env.DIR || '/mnt/project-files/yosou-app', emu = !!process.env.EMU, logFile = dir + '/results-log.json';
const keys = JSON.parse(fs.readFileSync(process.env.KEYS || dir + '/invites.private.json'));
const app = initializeApp(emu ? { projectId: 'demo-yosou', apiKey: 'demo' } : firebaseConfig), auth = getAuth(app), db = getFirestore(app);
if (emu) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080); }
const { user } = await signInAnonymously(auth);
await setDoc(doc(db, 'sessions', user.uid), { member: 'm1', token: keys[0] });
const all = async k => Object.fromEntries((await getDocs(collection(db, k))).docs.map(d => [d.id, d.data()]));
const log = fs.existsSync(logFile) ? JSON.parse(fs.readFileSync(logFile)) : {};
const bouts = mergeBouts(await all('bouts'));
for (const a of process.argv.slice(2)) {
  const [id, winner] = a.split('='), x = bouts.find(b => b.id === id);
  if (!x || !['red', 'blue', 'draw', 'nc'].includes(winner)) { console.log('× 指定が違う', a); process.exitCode = 1; continue; }
  if (x.cancelled) { console.log('- 中止の試合', id); continue; }
  if (log[id]) { console.log('- 一度入力済み。その後の変更は人の判断なので触らない', id); continue; }
  try {
    const wrote = await runTransaction(db, async t => {
      const ref = doc(db, 'results', id); if ((await t.get(ref)).exists()) return false;
      t.set(ref, { winner, by: 'm1', at: serverTimestamp() }); return true;
    });
    if (wrote) { log[id] = winner; fs.writeFileSync(logFile, JSON.stringify(log)); }
    console.log(wrote ? '○ 入力' : '- 先に入力あり', id, x[winner] || winner);
  } catch (e) { console.log('× 失敗', id, e.code); process.exitCode = 1; }
}
const results = await all('results');
for (const x of bouts) { const r = results[x.id]; console.log(x.id, x.label, `${x.red} vs ${x.blue}`, x.cancelled ? '中止' : r ? `→ ${x[r.winner] || r.winner}（${r.by}${log[x.id] && log[x.id] !== r.winner ? '・人が変更' : ''}）` : log[x.id] ? '→ 人が取消' : '未入力'); }
try {
  const names = await all('members');
  console.log(ranking(MEMBERS.map(m => ({ ...m, name: names[m.id]?.name || m.name })), bouts, await all('picks'), results, await all('weights')).map(r => `${r.rank}位 ${r.name} ${r.points}点 ${r.hits}的中 同点用${r.tie}`).join(' / '));
} catch (e) { console.log('順位は締切後に見える', e.code); }
process.exit();
