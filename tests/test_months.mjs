// 월운 검증 — 달의 글자·바뀌는 시각·지금 달·문장이 서로 맞는지
import { buildChart, computeWolun, ganzhiIndex, rateGanzhi, fortuneOfElement, STEM_ELEM, BRANCH_ELEM, TENGOD_GROUP } from '../saju_engine.mjs';
import { termUTC } from '../solar_terms.mjs';
import * as T from '../saju_text.mjs';
import { MONTH_TEXT as X, monthWord } from '../plain_month.mjs';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
let seed = 41; const rnd = n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; };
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
let push = 0, mism = 0, cell = 0, head = 0, dup = 0, side = 0, join = 0;
for (let i = 0; i < 3000; i++) {
  if (i % 100 === 0) at(Date.UTC(2026, rnd(24), 1 + rnd(28), rnd(24)));
  const c = mk(1935 + rnd(90), 1 + rnd(12), 1 + rnd(28), rnd(24), rnd(60), rnd(2) ? 'male' : 'female', rnd(6) === 0), q = T.monthReading(c);
  q.items.forEach(m => {
    const text = m.lines.join(' '), lead = m.lines[0], f = rateGanzhi(m.stem, m.branch, c.yongsin);
    const big = c.daeun.list.find(d => (m.startMs + m.endMs) / 2 >= d.startMs && (m.startMs + m.endMs) / 2 < d.endMs), yr = c.seun.find(s => s.year === m.sajuYear);
    if (!yr || f.level !== m.level) mism++;
    const low = (big && big.fortune.score <= -1) || yr.fortune.score <= -1;
    // 첫 문장을 따로 만들어 통째로 비교
    const gods = [TENGOD_GROUP[m.stemGod], TENGOD_GROUP[m.branchGod]], fs = [fortuneOfElement(STEM_ELEM[m.stem], c.yongsin), fortuneOfElement(BRANCH_ELEM[m.branch], c.yongsin)];
    const k5 = (m.calYear * 12 + m.month) % 5, Y = `${m.month === 1 ? '아직 이어지는 ' : ''}${m.sajuYear}년`, dBad = !!big && big.fortune.score <= -1, yBad = yr.fortune.score <= -1, isGood = /길$/.test(m.level);
    const want = isGood && low ? X.LEAD_LOW[k5](m.level === '대길', dBad && yBad ? `10년 흐름과 ${Y} 흐름이 모두` : dBad ? '10년 흐름이' : `${Y} 흐름이`)
      : X.LEAD[m.level === '평' && fs[0] * fs[1] < 0 ? '섞임' : m.level][k5] + (['주의', '흉'].includes(m.level) && !low && yr.fortune.score >= 1 ? ' ' + X.LEAD_HIGH[k5](Y) : '');
    if (lead !== want) head++;
    // 좋은 점·보통·조심할 점이 그 달 기운의 맞는 칸에서 왔는지
    const idx = gods[0] === gods[1] ? [0] : [0, 1], words = idx.map(j => monthWord(gods[j], m.band));
    [['<b>좋은 점</b> ', f => f > 0], ['', f => f === 0], ['<b>조심할 점</b> ', f => f < 0]].forEach(([tag, p], col) => {
      const use = idx.filter(j => p(fs[j])).map(j => X.THEME[m.band][gods[j]][col]);
      const opts = use.length ? use.reduce((a, b) => a.flatMap(x => b.map(y => (x ? x + ' ' : '') + y)), ['']) : [];
      const got = m.lines.slice(1).filter(l => (tag ? l.startsWith(tag) : !/^<b>|달이라, /.test(l)));
      if (got.length !== (use.length ? 1 : 0) || (got.length && !opts.includes(got[0].slice(tag.length)))) cell++;
    });
    if (words.length === 1 ? m.word !== words[0] : ![`${words[0]}와 ${words[1]}`, `${words[0]}과 ${words[1]}`].includes(m.word)) cell++;
    const bold = [...X.LEAD.대길, ...X.LEAD.길].includes(lead), good = m.level === '대길' || m.level === '길';
    if (bold !== (good && !low) || (good && low && !/조심스러/.test(lead))) push++;
    if (['주의', '흉'].includes(m.level) && !X.LEAD[m.level].some(l => lead.startsWith(l))) push++;
    if (['대길', '길'].includes(m.level) && !/<b>좋은 점/.test(text)) side++;
    if (['주의', '흉'].includes(m.level) && !/<b>조심할 점/.test(text)) side++;
    if (new Set(m.lines).size !== m.lines.length || (text.match(/다만/g) || []).length > 1) dup++;
    m.lines.forEach((l, k) => { const hap = /나의 자리와 (어울리는|잘 맞는) 달/.test(l), chung = /자리(와 부딪히는|가 (흔들리|움직이)는) 달/.test(l), worry = k && /^(<b>조심할 점|또 |다만 |한편 |그리고 )/.test(m.lines[k - 1]); if (/^(또|그래도|그리고) /.test(l) && !worry || /^(다만|한편) /.test(l) && worry || hap && l.startsWith('그래도 ') !== !!worry || chung && !/^(또|다만|한편|그리고) /.test(l)) join++; });
  });
  const years = c.seun.filter(s => s.year >= T.thisYearOf(c) && s.fortune.score >= 1), calm = s => { const d = s.year === c.curSajuYear && s.year === T.thisYearOf(c) ? c.daeun.list[c.daeun.currentIdx] : c.daeun.list.find(d => Date.UTC(s.year, 6, 1) >= d.startMs && Date.UTC(s.year, 6, 1) < d.endMs); return !d || d.fortune.score > -1; };
  if (years.some(calm) !== /추진하기 좋습니다/.test(T.futureReading(c).lines.join(' '))) push++;
  const free = q.next.filter(m => m.fortune.score >= 1 && !m.low).length;
  if (!!free !== /이때로 잡으면/.test(q.lines.join(' '))) push++;
}
real();
ok(!mism, '모든 달에 그해 운이 있고 등급이 같은 규칙으로 매겨짐');
ok(!push, '10년·해의 흐름이 조심스러우면 좋은 달에도 크게 벌이라고 하지 않음');
ok(!head, '첫 문장이 등급과 10년·해의 흐름에 맞음');
ok(!cell, '제목 낱말과 좋은 점·조심할 점이 그 달에 들어오는 기운과 맞음');
ok(!side, '좋은 달에는 좋은 점, 조심할 달에는 조심할 점이 반드시 있음');
ok(!join, '또·다만·그래도가 바로 앞 문장과 맞음');
ok(!dup, '한 달 안에 되풀이되는 문장 없음');
// 5) 문장 표 — 칸마다 여덟 개, 나이대 안에서 겹치지 않고, 어떤 달에 놓여도 어긋나지 않는 말만
let hole = 0, same = 0, bad = [];
for (const [band, t] of Object.entries(X.THEME)) {
  const all = Object.values(t).flat(2);
  if (all.length !== 5 * 3 * 8) hole++;
  same += all.length - new Set(all).size;
  const parts = all.flatMap(x => x.split('. ')); same += parts.length - new Set(parts).size;
  Object.values(t).forEach(([good, mid, care]) => {
    good.forEach(x => { if (/새로|벌이|도전|투자|결정|계약하|쉽게 보/.test(x)) bad.push(x); });
    care.forEach(x => { if (/달입니다|미루|미뤄|취소/.test(x)) bad.push(x); });
    [good, mid, care].flat().forEach(x => { if (!/(다|요)\.$/.test(x) || /(^|\. )(또|다만|한편|그래도|그리고) |이 달|이달/.test(x) || band === 'kid' && /직장|계약|배우자|동업|보증|투자|거래처|수입|자동이체/.test(x)) bad.push(x); });
  });
}
Object.values(X.LEAD).forEach(l => { if (l.length !== 5 || new Set(l).size !== 5) hole++; });
Object.values(X.MEET).forEach(o => Object.values(o).forEach(l => { if (l.length !== 2 || new Set(l).size !== 2) hole++; }));
[X.LEAD.평, X.LEAD.주의, X.LEAD.흉, X.LEAD.섞임, X.LEAD_LOW.flatMap(f => [f(true, '10년 흐름이'), f(false, '10년 흐름이')])].flat().forEach(x => { if (/크게 벌이세요|벌여 보세요|벌이기 좋|새 일을 (크게|시작)|도전해/.test(x)) bad.push(x); });
if (X.LEAD_LOW.length !== 5 || X.LEAD_HIGH.length !== 5) hole++;
ok(!hole && !same, `문장 표에 빈칸과 겹치는 문장이 없음 (겹침 ${same})`);
ok(!bad.length, '좋은 점은 부추기지 않고, 조심할 점은 달 전체를 말하지 않음 ' + bad.join(' / '));

// 6) 되풀이와 흔들림 — 다섯 해 동안 매달 열어 본다
let near = 0, over = 0, moved = 0, seen = 0; const used = new Set(), gapOf = {};
for (let i = 0; i < 360; i++) {
  const p = [[1936, 1965, 2013][i % 3] + rnd(i % 3 === 1 ? 40 : 12), 1 + rnd(12), 1 + rnd(28), rnd(24), 0, rnd(2) ? 'male' : 'female'], memo = new Map();
  for (let k = 0; k < 60; k += 1 + rnd(3)) {
    at(Date.UTC(2026, k, 15)); const q = T.monthReading(mk(...p)), pos = {};
    q.items.forEach((m, j) => {
      const id = m.startMs, v = m.band + m.level + m.lines.join('|'); seen++;
      if (memo.has(id) && memo.get(id) !== v) moved++; memo.set(id, v);
      m.lines.forEach(l => l.replace(/<b>.*?<\/b> |^(또|다만|한편|그래도|그리고) /g, '').split(/(?<=\.) /).forEach(x => { used.add(x); (pos[x] ??= []).push(j); }));
    });
    Object.values(pos).forEach(a => { if (a.length > 3) over++; a.slice(1).forEach((b, j) => { const g = b - a[j]; gapOf[g] = (gapOf[g] || 0) + 1; if (g < 5) near++; }); });
  }
}
real();
const flat = [...Object.values(X.THEME).flatMap(t => Object.values(t).flat(2)), ...Object.values(X.MEET).flatMap(o => Object.values(o).flat()), ...Object.values(X.LEAD).flat()].flatMap(x => x.split(/(?<=\.) /)), miss = [...new Set(flat)].filter(x => !used.has(x));
ok(!near && !over, `같은 문장은 다섯 달 안에 다시 나오지 않음 (13달에 세 번까지, 간격별 ${JSON.stringify(gapOf)})`);
ok(!moved, `언제 열어도 같은 달은 같은 풀이 (${seen}달, 달라짐 ${moved})`);
ok(!miss.length, `써 둔 문장이 모두 실제로 나옴 (안 나온 것 ${miss.length})`);
console.log(fails ? `\n${fails}건 실패` : '\n모두 통과');
process.exit(fails ? 1 : 0);
