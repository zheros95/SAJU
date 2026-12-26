// 출생 시각 보정 — 서머타임, 1954~61년 표준시, 자정 경계, 윤달
import { buildChart, correctTime, leapMonthStart } from '../saju_engine.mjs';
let fails = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) fails++; };
const P = (d, t, x = {}) => { const [year, month, day] = d.split('-').map(Number), [hour, minute] = t.split(':').map(Number); return buildChart({ year, month, day, hour, minute, isLunar: false, isLeap: false, gender: 'male', hourUnknown: false, ...x }); };
const gz = c => ['year', 'month', 'day', 'hour'].map(k => c.pillars[k].join('')).join(' ');

// 1) 서머타임이면 1시간을 뺀 시각의 사주
for (const [d, t, want] of [['1988-07-15', '10:00', '戊辰 己未 辛未 壬辰'], ['1987-08-01', '08:00', '丁卯 丁未 壬午 癸卯'], ['1949-06-01', '10:00', '甲辰'], ['1955-07-01', '10:00', '丙辰']])
  ok(gz(P(d, t)).endsWith(want), `${d} ${t} → ${gz(P(d, t))}`);
ok(P('1988-07-15', '10:00').time.dst === 60 && P('1952-07-15', '10:00').time.dst === 0 && P('1961-07-15', '10:00').time.dst === 0, '1988 적용, 1952·1961 미시행');
ok(P('1988-07-15', '00:30').time.std.day === 14, '서머타임 0시대 출생은 표준시로 전날');
ok(P('1988-07-15', '00:30').solar.day === 15, '나이를 세는 생일은 입력한 날짜 그대로');
// 2) 시작·종료 경계
ok(P('1987-05-10', '01:59').time.dst === 0 && P('1987-05-10', '02:30').time.edge === 'gap' && P('1987-05-10', '03:00').time.dst === 60, '1987 시작: 02시대는 없던 시각');
ok(P('1987-10-11', '02:30').time.edge === 'twice' && P('1987-10-11', '03:00').time.dst === 0, '1987 종료: 02시대는 두 번 있던 시각');
ok(P('1948-09-12', '23:30').time.edge === 'twice' && P('1948-09-13', '00:00').time.dst === 0, '1948 종료: 밤 11시대가 두 번');
// 3) 표준시 30분 보정이 일주를 넘기지 않는다
ok(P('1955-03-10', '23:25').pillars.day.join('') === P('1955-03-10', '23:35').pillars.day.join(''), `1955-03-10 23:25·23:35 일주 같음 (${P('1955-03-10', '23:35').pillars.day.join('')})`);
ok(P('1955-03-10', '12:00').time.shift === 2 && P('1955-07-10', '12:00').time.shift === 62 && P('1990-03-10', '12:00').time.shift === 32, '시기별 보정 분: 2·62·32');
// 4) 자정 근처 — 다른 기준의 일주를 함께 알려 준다
const a = P('1990-03-15', '23:55'), b = P('1990-03-16', '00:10'), n = P('1990-03-16', '00:40');
ok(a.pillars.day.join('') === '己卯' && a.time.altDay.join('') === '庚辰', '23:55 → 己卯, 다른 기준 庚辰');
ok(b.pillars.day.join('') === '庚辰' && b.time.altDay.join('') === '己卯' && !n.time.altDay, '00:10 → 庚辰, 다른 기준 己卯 / 00:40은 안내 없음');
// 5) 시스템 시간대 자료와 대조 — 1945~1995 표준시 환산이 같은지
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
let bad = 0, total = 0;
for (let ms = Date.UTC(1945, 8, 9); ms < Date.UTC(1995, 0, 1); ms += 11 * 3600000 + 17 * 60000) {
  const q = Object.fromEntries(fmt.formatToParts(ms).map(x => [x.type, +x.value]));
  const r = correctTime(q.year, q.month, q.day, q.hour, q.minute), k = r.kst;
  total++;
  if (r.edge) continue;
  if (Date.UTC(k.year, k.month - 1, k.day, k.hour, k.minute) - 9 * 3600000 !== ms) { bad++; if (bad < 4) console.log('  다름', q, r); }
}
ok(!bad, `Asia/Seoul 자료와 ${total}건 대조, 불일치 ${bad}`);
// 6) 윤달
let msg = ''; try { P('1977-08-01', '10:00', { isLunar: true, isLeap: true }); } catch (e) { msg = e.message; }
ok(msg.startsWith('1977년에는 윤8월이 없습니다'), `없는 윤달 안내: ${msg}`);
const L = leapMonthStart(2025, 6);
ok(L && L.month === 7 && L.day === 25 && !leapMonthStart(2025, 7), '2025년 윤6월은 양력 7월 25일부터');

console.log(fails ? `\n${fails}건 실패` : '\n모두 통과');
process.exit(fails ? 1 : 0);
