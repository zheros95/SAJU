// 해석 규칙 검증 — 운 등급·재물 점수·궁합 점수가 풀이 문장과 어긋나지 않는지 무작위 명식으로 본다
const dir = process.argv[2] ? new URL(process.argv[2].replace(/\/?$/, '/'), 'file://') : new URL('../', import.meta.url);
const { buildChart, compatibility, rateGanzhi, fortuneOfElement, elemRole, godGroupOfElement } = await import(new URL('saju_engine.mjs', dir));
const T = await import(new URL('saju_text.mjs', dir));
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
let seed = 23; const rnd = n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; };
const PURE = { 목: '甲寅', 화: '丙午', 토: '戊辰', 금: '庚申', 수: '壬子' };
const GOOD = ['대길', '길'], BAD = ['주의', '흉'];
const cs = [];
for (let i = 0; i < 4000; i++) {
  const p = { year: 1940 + rnd(67), month: 1 + rnd(12), day: 1 + rnd(28), hour: rnd(24), minute: rnd(60), isLunar: false, isLeap: false, gender: rnd(2) ? 'male' : 'female', hourUnknown: rnd(8) === 0 };
  const c = buildChart(p); c.input = p; cs.push(c);
}

// 1) 운 등급
const n = { cause: 0, drain: 0, help: 0, yong: 0, role: 0 };
const CAUSE = [[/책임·압박/, '관성'], [/돈 들어올/, '재성'], [/재능을 쏟아/, '식상']];
cs.forEach(c => {
  const ys = c.yongsin, weak = /신약/.test(ys.level), cause = weak && CAUSE.find(([re]) => re.test(ys.reason))[1];
  for (const [e, g] of Object.entries(PURE)) {
    const lv = rateGanzhi(g[0], g[1], ys).level, grp = godGroupOfElement(c.dayStem, e), f = fortuneOfElement(e, ys), r = elemRole(e, ys);
    if (grp === cause && e !== ys.helper && !BAD.includes(lv)) n.cause++;
    if (weak && ['식상', '재성', '관성'].includes(grp) && GOOD.includes(lv)) n.drain++;
    if (weak && ['인성', '비겁'].includes(grp) && !GOOD.includes(lv)) n.help++;
    if (e === ys.primary && !GOOD.includes(lv)) n.yong++;
    if ((/용신|희신/.test(r) && f < 0) || (/기신|구신/.test(r) && f >= 0)) n.role++;
  }
});
ok(!n.cause, `힘이 약한 원인으로 짚은 기운의 운은 '조심' 이하 (어긋남 ${n.cause})`);
ok(!n.drain, `힘이 약하면 힘을 빼는 운이 '좋음'이 되지 않음 (어긋남 ${n.drain})`);
ok(!n.help, `힘이 약하면 나를 돕는 운은 '좋음' 이상 (어긋남 ${n.help})`);
ok(!n.yong, `필요한 기운의 운은 '좋음' 이상 (어긋남 ${n.yong})`);
ok(!n.role, `역할 이름과 점수의 방향이 같음 (어긋남 ${n.role})`);

// 2) 재물 점수
const W = cs.map(c => ({ c, r: T.wealthLuck(c), d: c.daeun.list[c.daeun.currentIdx] })).filter(x => x.r.showScore && x.d);
const rate = xs => xs.filter(x => x.r.score >= 64).length / xs.length;
const has = (x, id) => x.r.judgments.find(j => j.id === id);
const all = rate(W), low = rate(W.filter(x => BAD.includes(x.d.fortune.level))), high = rate(W.filter(x => GOOD.includes(x.d.fortune.level))), jd = rate(W.filter(x => has(x, 'jae_da_sin_yak')));
const p = v => (v * 100).toFixed(1) + '%';
ok(low < high, `재물 '좋음' 이상: 조심스러운 10년 운 ${p(low)} < 좋은 10년 운 ${p(high)}`);
ok(jd < all * 0.5, `재물 '좋음' 이상: 돈을 감당하기 벅찬 사주 ${p(jd)} < 전체 ${p(all)}의 절반`);
ok(!W.some(x => BAD.includes(x.d.fortune.level) && has(x, 'daeun_jae') && !(has(x, 'daeun_jae').delta < 0 && has(x, 'daeun_jae').status === '성립')), '조심스러운 10년 운의 재물 기운은 온전히 감점');
ok(!W.some(x => has(x, 'jae_da_sin_yak') && !/돈 들어올/.test(x.c.yongsin.reason)), '재다신약은 힘이 약한 원인이 재물일 때만');
ok(!W.some(x => /신약/.test(x.c.strength.level) && ['성립', '조건부'].includes(has(x, 'siksang_saengjae')?.status)), '힘이 약하면 식상생재를 적용하지 않음');

const push = cs.filter(c => { const L = { wealth: T.wealthLuck(c), career: T.careerLuck(c), love: T.loveLuck(c), health: T.healthLuck(c) }, o = T.overview(c, L); return /신중하게 움직이세요/.test(o.year.lines[0]) && /적극적으로/.test(o.todo[0]); }).length;
ok(!push, `10년 흐름이 조심스러우면 '적극적으로 도전'을 권하지 않음 (어긋남 ${push})`);

// 3) 궁합 점수
let asym = 0, harm = 0, claim = 0; const sc = [];
for (let i = 0; i < 3000; i++) {
  const a = cs[rnd(cs.length)], b = cs[rnd(cs.length)], r = compatibility(a, b), q = compatibility(b, a), t = T.compatibilityReading(a, b);
  sc.push(r.score); if (r.score !== q.score) asym++;
  const bad = r.complement.bFillsA.filter(e => fortuneOfElement(e, a.yongsin) < 0).length + r.complement.aFillsB.filter(e => fortuneOfElement(e, b.yongsin) < 0).length;
  const good = r.complement.bFillsA.filter(e => fortuneOfElement(e, a.yongsin) > 0).length + r.complement.aFillsB.filter(e => fortuneOfElement(e, b.yongsin) > 0).length;
  const none = r.complement.bFillsA.length + r.complement.aFillsB.length === 0;
  if (bad && !good && r.complement.score >= 50) harm++;
  const s = t.sections.find(x => x.title === '서로 채워주는 기운');
  if (!good && !none && /채워 줌|채워 주는 조합입니다/.test(s.head + s.body)) claim++;
}
const kids = [], NOW = new Date().getFullYear();
for (let i = 0; i < 300; i++) { const q = { year: NOW - 1 - rnd(16), month: 1 + rnd(12), day: 1 + rnd(28), hour: rnd(24), minute: 0, isLunar: false, isLeap: false, gender: rnd(2) ? 'male' : 'female', hourUnknown: false }; const c = buildChart(q); c.input = q; kids.push(c); }
let broken = 0; for (let i = 0; i < 3000; i++) { const a = (i % 2 ? kids : cs)[rnd(300)], b = cs[rnd(cs.length)], t = T.compatibilityReading(a, b); if (/undefined|null|NaN|  |\.\./.test([...t.lines, ...t.sections.flatMap(s => [s.head, s.body])].join('|'))) broken++; }
ok(!broken, `궁합 문장에 빈 값 없음 (어린이 포함, ${broken})`);
ok(!asym, `두 사람의 순서를 바꿔도 점수가 같음 (다름 ${asym})`);
ok(!harm && !claim, `부담이 되는 기운은 가산하지도, 채워 준다고 말하지도 않음 (점수 ${harm} · 문장 ${claim})`);
ok(Math.min(...sc) < 48 && Math.max(...sc) >= 78, `점수가 고르게 갈림 (${Math.min(...sc)}~${Math.max(...sc)}점)`);
console.log(fails ? `\n${fails}건 실패` : '\n모두 통과');
process.exit(fails ? 1 : 0);
