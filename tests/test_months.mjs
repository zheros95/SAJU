// 월운 검증 — 달의 글자·바뀌는 시각·지금 달·문장이 서로 맞는지
import { buildChart, computeWolun, ganzhiIndex, rateGanzhi } from '../saju_engine.mjs';
import { termUTC } from '../solar_terms.mjs';
import * as T from '../saju_text.mjs';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
let seed = 41; const rnd = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
const mk = (year, month, day, hour = 9, minute = 0, gender = 'male', hourUnknown = false) => { const p = { year, month, day, hour, minute, isLunar: false, isLeap: false, gender, hourUnknown }; const c = buildChart(p); c.input = p; return c; };
const RealDate = Date;
const at = ms => { globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [ms])); } static now() { return ms; } }; };
const real = () => { globalThis.Date = RealDate; };

// 1) 달의 글자 — 그 시각에 태어난 사람의 월주·연주와 같아야 한다
const me = mk(1985, 6, 15); let diff = 0, gap = 0, order = 0, n = 0;
for (let y = 2024; y <= 2048; y++) {
  const w = computeWolun(me.pillars, me.yongsin, new Date(Date.UTC(y, rnd(12), 1 + rnd(28), rnd(24))), 13);
  w.forEach((m, i) => {
    n++;
    for (const ms of [m.startMs + 120000, (m.startMs + m.endMs) / 2, m.endMs - 120000]) {
      const k = new Date(ms + 9 * 3600000), p = mk(k.getUTCFullYear(), k.getUTCMonth() + 1, k.getUTCDate(), k.getUTCHours(), k.getUTCMinutes()).pillars;
      if (p.month.join('') !== m.stem + m.branch || (m.sajuYear - 4) % 60 !== ganzhiIndex(...p.year)) diff++;
    }
    if (i && m.startMs !== w[i - 1].endMs) gap++;
    if (i && ganzhiIndex(m.stem, m.branch) !== (ganzhiIndex(w[i - 1].stem, w[i - 1].branch) + 1) % 60) order++;
  });
}
ok(!diff, `달의 글자가 월주 계산과 같음 (${n}달 × 3시점, 어긋남 ${diff})`);
ok(!gap && !order, '달이 빈틈없이 이어지고 60갑자가 하나씩 나아감');

// 2) 바뀌는 순간 — 1분 전과 1분 뒤
let edge = 0;
for (let y = 2026; y <= 2030; y++) for (let k = 0; k < 12; k++) {
  const t = termUTC(y, k), a = computeWolun(me.pillars, me.yongsin, new Date(t - 60000))[0], b = computeWolun(me.pillars, me.yongsin, new Date(t + 60000));
  if (a.month !== (k + 11) % 12 + 1 || b[0].month !== k + 1 || b[0].startMs !== t || b.length !== 13 || b[12].month !== k + 1 || b.filter(m => m.current).length !== 1) edge++;
}
ok(!edge, '절입 1분 전은 앞 달, 1분 뒤는 새 달 (60번)');

// 3) 화면 — 연말연시, 절기 전후
at(Date.UTC(2026, 11, 20)); let r = T.monthReading(mk(1985, 6, 15));
ok(r.cur.month === 12 && !r.preNote && r.next.length === 12 && r.next[0].month === 1 && r.next[0].calYear === 2027 && r.next[11].month === 12, '12월 20일 → 지금 12월, 내년 1~12월');
ok(!/지난해|올해/.test(r.lines.join('')), '12월에는 앞으로의 달을 모두 내년으로 적음');
at(Date.UTC(2027, 0, 3)); r = T.monthReading(mk(1985, 6, 15));
ok(r.cur.month === 12 && /^1월의 기운은 1월 5일부터/.test(r.preNote) && /12월의 기운이 이어집니다/.test(r.preNote) && !/내년/.test(r.lines.join('')), '1월 3일 → 12월의 기운이라는 안내, 앞으로의 달은 올해');
at(Date.UTC(2027, 0, 5, 1)); r = T.monthReading(mk(1985, 6, 15));
ok(/~ 1월 5일$/.test(r.cur.span) && /^1월의 기운은 오늘 23:09부터/.test(r.preNote), '절기 당일 바뀌기 전 → 오늘까지로 적고 시각을 알림');
at(Date.UTC(2027, 0, 5, 14, 20)); r = T.monthReading(mk(1985, 6, 15));
ok(r.cur.month === 1 && !r.preNote, '절기 당일 바뀐 뒤 → 새 달');
at(Date.UTC(2026, 11, 26)); r = T.monthReading(mk(1962, 2, 16));
ok(r.items[1].band === 'adult' && r.items[4].band === 'senior', '1년 안에 65세가 되면 그 달부터 문장이 바뀜');
at(Date.UTC(2027, 6, 20)); r = T.monthReading(mk(1985, 6, 15));
ok(r.cur.month === 7 && r.next[0].month === 8 && r.next[11].calYear === 2028, '7월 20일 → 8월부터 다음 해 7월까지');

// 4) 문장이 등급·큰 흐름과 어긋나지 않는지
let push = 0, mism = 0, dup = 0, side = 0, join = 0;
for (let i = 0; i < 3000; i++) {
  if (i % 100 === 0) at(Date.UTC(2026, rnd(24), 1 + rnd(28), rnd(24)));
  const c = mk(1935 + rnd(90), 1 + rnd(12), 1 + rnd(28), rnd(24), rnd(60), rnd(2) ? 'male' : 'female', rnd(6) === 0), q = T.monthReading(c);
  q.items.forEach(m => {
    const text = m.lines.join(' '), lead = m.lines[0], f = rateGanzhi(m.stem, m.branch, c.yongsin);
    const big = c.daeun.list.find(d => (m.startMs + m.endMs) / 2 >= d.startMs && (m.startMs + m.endMs) / 2 < d.endMs), yr = c.seun.find(s => s.year === m.sajuYear);
    if (!yr || f.level !== m.level) mism++;
    const low = (big && big.fortune.score <= -1) || yr.fortune.score <= -1;
    if (low && /이때로 잡으면|밀고 나가|새로운 (시도|활동)/.test(text)) push++;
    if (['주의', '흉'].includes(m.level) && /잘 풀리는 달|순조로운/.test(lead)) push++;
    if (['대길', '길'].includes(m.level) && !/<b>좋은 점/.test(text)) side++;
    if (['주의', '흉'].includes(m.level) && !/<b>조심할 점/.test(text)) side++;
    if (new Set(m.lines).size !== m.lines.length || (text.match(/다만/g) || []).length > 1) dup++;
    m.lines.forEach((l, k) => { const worry = k && /^(<b>조심할 점|또 |다만 |한편 )/.test(m.lines[k - 1]); if (/^(또|그래도) /.test(l) && !worry || /^(다만|한편) /.test(l) && worry) join++; });
  });
  const years = c.seun.filter(s => s.year >= T.thisYearOf(c) && s.fortune.score >= 1), calm = s => { const d = s.year === c.curSajuYear && s.year === T.thisYearOf(c) ? c.daeun.list[c.daeun.currentIdx] : c.daeun.list.find(d => Date.UTC(s.year, 6, 1) >= d.startMs && Date.UTC(s.year, 6, 1) < d.endMs); return !d || d.fortune.score > -1; };
  if (years.some(calm) !== /추진하기 좋습니다/.test(T.futureReading(c).lines.join(' '))) push++;
  const free = q.next.filter(m => m.fortune.score >= 1 && !m.low).length;
  if (!!free !== /이때로 잡으면/.test(q.lines.join(' '))) push++;
}
real();
ok(!mism, '모든 달에 그해 운이 있고 등급이 같은 규칙으로 매겨짐');
ok(!push, '10년·해의 흐름이 조심스러우면 좋은 달에도 크게 벌이라고 하지 않음');
ok(!side, '좋은 달에는 좋은 점, 조심할 달에는 조심할 점이 반드시 있음');
ok(!join, '또·다만·그래도가 바로 앞 문장과 맞음');
ok(!dup, '한 달 안에 되풀이되는 문장 없음');
console.log(fails ? `\n${fails}건 실패` : '\n모두 통과');
process.exit(fails ? 1 : 0);
