// 화면 문구 검증 — 무작위 명식 3,000건의 모든 쉬운 문장을 만들어 빈 값·조사 오류·나이에 안 맞는 말을 찾는다
import { buildChart } from '../saju_engine.mjs';
import * as T from '../saju_text.mjs';
import { plainOf, COUNTER_EASY, bandOf } from '../plain.mjs';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
let seed = 7; const rnd = n => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; };
const bad = new Map(), hit = (k, t) => { const x = bad.get(k) || []; x.push(t); bad.set(k, x); };
const NOW = new Date().getFullYear();
const KID = /연애|결혼|배우자|이성 인연|투자|동업|이직|창업|승진|출산|부동산/, SENIOR = /승진|이직|창업|출산|동업을 고민/;
const JARGON = /식상|재성|관성|인성|비겁|신강|신약|용신|격국|투간|통근|월령|도식|상관견관/;
const batchim = ch => (ch.charCodeAt(0) - 0xac00) % 28;
let n = 0; const seen = new Set(), lost = new Set();
const month = c => { const r = T.monthReading(c); return [r.preNote, ...r.lines, ...r.items.filter(m => m.band === bandOf(c.curAge)).flatMap(m => [m.word, m.span, ...m.lines])]; };
const flat = c => {
  const L = { wealth: T.wealthLuck(c), career: T.careerLuck(c), love: T.loveLuck(c), health: T.healthLuck(c) }, o = T.overview(c, L), y = T.thisYearOf(c);
  Object.values(L).forEach(r => { if (!r.items.length) hit('빈 카드', r.title);
    r.judgments?.forEach(j => { seen.add(j.id + '/' + j.status + '/' + (j.v || ''));
      if (j.status === '조건부') j.counter.forEach(x => { if (!COUNTER_EASY.some(([re]) => re.test(x))) lost.add(x); });
      if (['성립', '조건부'].includes(j.status) && !['gyeok', 'spouse_palace', 'top_god'].includes(j.id) && !plainOf(j, 'adult')) hit('쉬운 문장 없음', j.id + '/' + j.status + '/' + j.v); }); });
  const items = Object.values(L).flatMap(r => r.items.flatMap(i => [i.text, i.why, i.when, i.caution, ...i.notes]).concat(r.note));
  return {
    now: [o.who.text, ...o.year.lines, ...o.tiles.map(t => t.line), ...o.todo, ...o.caution, o.hourNote, ...items, ...(y + 1 - c.solar.year < 19 || c.curAge >= 19 ? T.yearReading(c, y + 1).lines : []), T.todayReading(c).tip, ...T.todayReading(c).lines, ...month(c)],
    basic: [...T.easyProfile(c).flatMap(r => [r.t, r.note]), ...T.futureReading(c).lines, ...T.pastReading(c).lines],
    deep: [...T.relationsReading(c).lines, ...T.relationsReading(c).items.map(i => i.desc), ...T.pillarReadings(c).flatMap(p => [p.life, ...p.lines]), ...T.comprehensiveSummary(c)],
  };
};
for (let i = 0; i < 3000; i++) {
  const hourUnknown = rnd(6) === 0;
  const p = { year: NOW - 1 - rnd(NOW - 1931), month: 1 + rnd(12), day: 1 + rnd(28), hour: hourUnknown ? 12 : rnd(24), minute: rnd(12) * 5, isLunar: false, isLeap: false, gender: rnd(2) ? 'male' : 'female', hourUnknown };
  const c = buildChart(p); c.input = p;
  const f = flat(c), tag = `${p.year}-${p.month}-${p.day} ${hourUnknown ? '?' : p.hour} ${p.gender}`;
  const strip = t => String(t || '').replace(/<[^>]+>/g, '');
  [...f.now, ...f.basic, ...f.deep].map(strip).filter(Boolean).forEach(t => { n++;
    if (/undefined|null|NaN|\[object/.test(t)) hit('빈 값', tag + ' ' + t);
    if (/\.\.|입니다입|  |\(\)|은는/.test(t)) hit('문장 깨짐', tag + ' ' + t);
    for (const m of t.matchAll(/([가-힣])(와|과|를|을|는|은)(?= )/g)) { // 조사 앞 받침
      const b = batchim(m[1]) > 0; if (['와', '를'].includes(m[2]) && b) hit('조사', t); if (m[2] === '을' && !b && !/[가를]을/.test(m[0]) && !/마을|가을|노을/.test(m[0])) hit('조사', t); }
  });
  [...f.now, ...f.basic].map(strip).forEach(t => { if (JARGON.test(t)) hit('쉬운 글에 전문 용어', t); });
  if (c.curAge < 19) f.now.map(strip).filter(t => !/적지 않았습니다/.test(t)).forEach(t => { if (KID.test(t)) hit('어린이 화면', t); });
  if (c.curAge >= 65) f.now.map(strip).forEach(t => { if (SENIOR.test(t)) hit('고령 화면', t); });
}
for (const [k, v] of bad) console.log(`  [${k}] ${v.length}건:`, [...new Set(v)].slice(0, 6));
for (const k of ['빈 카드', '쉬운 문장 없음', '빈 값', '문장 깨짐', '조사', '쉬운 글에 전문 용어', '어린이 화면', '고령 화면']) ok(!bad.has(k), `${k} 0건`);
ok(!lost.size, `반대 근거가 모두 쉬운 말로 옮겨짐${lost.size ? ' — 빠짐: ' + [...lost].slice(0, 8).join(' | ') : ''}`);
console.log(`   문장 ${n.toLocaleString()}개, 판단 유형 ${seen.size}가지`);
// 궁합: 동성·미성년이면 부부 문장 없음
const mk = (year, gender) => { const p = { year, month: 5, day: 5, hour: 9, minute: 0, isLunar: false, isLeap: false, gender, hourUnknown: false }; const c = buildChart(p); c.input = p; return c; };
let cp = 0; for (let y = 1950; y < 2006; y++) for (const [a, b] of [[mk(y, 'male'), mk(y + 3, 'male')], [mk(NOW - 10, 'male'), mk(y, 'female')]]) { const r = T.compatibilityReading(a, b); const kid = a.curAge < 19 || b.curAge < 19; if ((kid ? /부부|이성|배우자|끌리|끌립|짝이/ : /부부|이성|배우자/).test([...r.lines, ...r.sections.map(s => s.body)].join(' ').replace(/배우자 자리/g, ''))) cp++; }
ok(!cp, '동성·미성년 궁합에 이성·부부 문장 없음');
// 입춘 전 1월: 화면의 '올해'는 달력의 해, 안내가 붙는다
const RealDate = Date; const at = iso => { globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [iso])); } static now() { return new RealDate(iso).getTime(); } }; };
at('2027-01-10T12:00:00+09:00'); let jan = T.yearReading(mk(1980, 'male')), jan2 = T.yearReading(mk(1980, 'male'), 2028);
ok(jan.year === 2027 && jan.word === '올해' && /입춘/.test(jan.preNote) && /2026년의 기운/.test(jan.preNote) && jan2.word === '내년' && !jan2.preNote, '1월 10일 → 올해 2027년 + 입춘 안내');
at('2027-03-10T12:00:00+09:00'); jan = T.yearReading(mk(1980, 'male'));
ok(jan.year === 2027 && !jan.preNote, '3월 10일 → 올해 2027년, 안내 없음');
globalThis.Date = RealDate;
// 없거나 약한 재물의 기운을 두고 서로 반대되는 말이 한 카드에 나오지 않는다
let clash = 0; for (let i = 0; i < 6000; i++) { const p = { year: 1940 + rnd(65), month: 1 + rnd(12), day: 1 + rnd(28), hour: rnd(24), minute: 0, isLunar: false, isLeap: false, gender: 'male', hourUnknown: false }; const c = buildChart(p); c.input = p; const t = T.wealthLuck(c).items.map(i => i.text).join(' '); if (/직접 좇기보다|단정하지/.test(t) && /균형을 잡아 주는 길/.test(t)) clash++; }
ok(!clash, '돈 카드 안에서 어긋나는 문장 없음');
console.log(fails ? `\n${fails}건 실패` : '\n모두 통과');
process.exit(fails ? 1 : 0);
