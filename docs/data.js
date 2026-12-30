// 大会・メンバー・試合の初期データと採点。表示名と対戦カードは画面からも直せる。
export const DEADLINE = Date.parse('2026-12-31T11:30:00+09:00'); // firestore.rules の締切と同じにする
export const MEMBERS = [
  { id: 'm1', name: 'すえよし' },
  { id: 'm2', name: 'おおた' },
  { id: 'm3', name: 'くしやま' },
];
const b = (id, label, red, blue, note = '') => ({ id, label, red, blue, note });
// tie: 体重超過で、超過した選手が勝っても公式記録は無効試合になる試合。1点固定で、同点のときの順位決めだけに使う
export const BOUTS = [
  b('b1', '第1試合', '梅野源治', '井原良太郎'),
  { ...b('b2', '第2試合', '火の鳥', '篠塚辰樹', '同点のときだけ使う試合'), tie: true },
  b('b3', '第3試合', '村元友太郎', '山本アーセン'),
  b('b4', '第4試合', '冨澤大智', 'ドンマイ川端'),
  b('b5', '第5試合', 'ヒロヤ', '平本丈'),
  b('b6', '第6試合', 'ホセ・トーレス', 'ヤマザト・エンゾ・マサミ'),
  { ...b('b7', '第7試合', 'ヴガール・ケラモフ', '三井俊希', '同点のときだけ使う試合'), tie: true },
  b('b8', '第8試合', 'クレベル・コイケ', '安井飛馬'),
  b('b9', '第9試合', '大島沙緒里', 'ナターシャ・クジュティナ', '女子スーパーアトム級タイトルマッチ'),
  b('b10', '第10試合', 'スダリオ剛', 'エドポロキング', 'ヘビー級GP JAPAN 決勝'),
  b('b11', '第11試合', '青木真也', '桜庭大世'),
  b('b12', '第12試合', '鈴木千裕', 'YA-MAN'),
  b('b13', '第13試合', 'ダニー・サバテロ', 'イリスベク・ティレノフ', 'バンタム級タイトルマッチ'),
  b('b14', '第14試合', 'ラジャブアリ・シェイドゥラエフ', '秋元強真', 'フェザー級タイトルマッチ'),
];
// 各自が選べる高得点の試合数。firestore.rules の上限と同じにする
export const LIMITS = { three: 2, two: 3 };
const TIE = new Set(BOUTS.filter(x => x.tie).map(x => x.id));
export const weightOf = (w, id) => (TIE.has(id) ? 1 : w?.three?.includes(id) ? 3 : w?.two?.includes(id) ? 2 : 1);

export const mergeBouts = edits => BOUTS.map(x => {
  const e = edits[x.id] || {};
  return { ...x, red: e.red || x.red, blue: e.blue || x.blue, rev: e.rev || 0, cancelled: !!e.cancelled };
});
// 選手変更の前に入れた予想（revが古いもの）は無効
export const validPick = (bout, pick) => (pick && pick.winner && (pick.rev || 0) === bout.rev ? pick : null);

export function score(bout, pick, result, weights) {
  const p = validPick(bout, pick);
  // 引き分け・無効試合・中止は全員0点
  if (bout.cancelled || !result || !p || p.winner !== result.winner) return { points: 0, hit: false };
  return { points: weightOf(weights, bout.id), hit: true };
}
export function ranking(members, bouts, picks, results, weights) {
  const rows = members.map(m => {
    let points = 0, hits = 0, tie = 0;
    for (const x of bouts) {
      const s = score(x, picks[m.id + '_' + x.id], results[x.id], weights[m.id]);
      if (x.tie) tie += s.points;
      else { points += s.points; hits += s.hit ? 1 : 0; }
    }
    return { ...m, points, hits, tie };
  }).sort((a, c) => c.points - a.points || c.tie - a.tie || c.hits - a.hits);
  rows.forEach((r, i) => {
    const q = rows[i - 1];
    r.rank = q && q.points === r.points && q.tie === r.tie && q.hits === r.hits ? q.rank : i + 1;
  });
  return rows;
}
