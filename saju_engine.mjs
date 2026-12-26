// saju_engine.mjs
// 명리 계산 엔진 — manseryeok(명식 8자)을 입력받아
// 지장간·십성·십이운성·신강약·용신·격국·대운·세운·신살을 도출한다.
// 참조: 옵시디언 wiki/사주 (음양오행·간지, 십성·십이운성, 용신·격국, 신살)

import { calculateSaju, lunarToSolar } from './manseryeok.mjs';
import { sajuYearMonth, daysToNearestTerm, termUTC, TERMS } from './solar_terms.mjs';

// ───────────────────────── 기본 상수 ─────────────────────────
export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

export const STEM_KO = { 甲: '갑', 乙: '을', 丙: '병', 丁: '정', 戊: '무', 己: '기', 庚: '경', 辛: '신', 壬: '임', 癸: '계' };
export const BRANCH_KO = { 子: '자', 丑: '축', 寅: '인', 卯: '묘', 辰: '진', 巳: '사', 午: '오', 未: '미', 申: '신', 酉: '유', 戌: '술', 亥: '해' };
export const BRANCH_ANIMAL = { 子: '쥐', 丑: '소', 寅: '호랑이', 卯: '토끼', 辰: '용', 巳: '뱀', 午: '말', 未: '양', 申: '원숭이', 酉: '닭', 戌: '개', 亥: '돼지' };

export const STEM_ELEM = { 甲: '목', 乙: '목', 丙: '화', 丁: '화', 戊: '토', 己: '토', 庚: '금', 辛: '금', 壬: '수', 癸: '수' };
export const BRANCH_ELEM = { 子: '수', 丑: '토', 寅: '목', 卯: '목', 辰: '토', 巳: '화', 午: '화', 未: '토', 申: '금', 酉: '금', 戌: '토', 亥: '수' };

// 음양 (천간)
export const STEM_YY = { 甲: '양', 乙: '음', 丙: '양', 丁: '음', 戊: '양', 己: '음', 庚: '양', 辛: '음', 壬: '양', 癸: '음' };

// 지지 정기(본기) — 십성은 정기 지장간으로 판정(체용 일치, 만세력 표기 관행)
export const BRANCH_MAIN = { 子: '癸', 丑: '己', 寅: '甲', 卯: '乙', 辰: '戊', 巳: '丙', 午: '丁', 未: '己', 申: '庚', 酉: '辛', 戌: '戊', 亥: '壬' };

// 지장간 (천간, 일수) — 여기/중기/정기 순
export const HIDDEN_STEMS = {
  子: [['壬', 10], ['癸', 20]],
  丑: [['癸', 9], ['辛', 3], ['己', 18]],
  寅: [['戊', 7], ['丙', 7], ['甲', 16]],
  卯: [['甲', 10], ['乙', 20]],
  辰: [['乙', 9], ['癸', 3], ['戊', 18]],
  巳: [['戊', 7], ['庚', 7], ['丙', 16]],
  午: [['丙', 10], ['己', 9], ['丁', 11]],
  未: [['丁', 9], ['乙', 3], ['己', 18]],
  申: [['戊', 7], ['壬', 7], ['庚', 16]],
  酉: [['庚', 10], ['辛', 20]],
  戌: [['辛', 9], ['丁', 3], ['戊', 18]],
  亥: [['戊', 7], ['甲', 7], ['壬', 16]],
};

// 오행 상생/상극
export const SHENG = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' }; // A가 B를 생
export const KE = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };   // A가 B를 극

export const ELEM_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
export const ELEM_LIST = ['목', '화', '토', '금', '수'];

// 계절(월지 기준)
export const BRANCH_SEASON = {
  寅: '봄', 卯: '봄', 辰: '봄',
  巳: '여름', 午: '여름', 未: '여름',
  申: '가을', 酉: '가을', 戌: '가을',
  亥: '겨울', 子: '겨울', 丑: '겨울',
};

// ───────────────────────── 십성 ─────────────────────────
// 일간(dayStem) 기준 target 천간의 십성
export function tenGodOfStem(dayStem, targetStem) {
  const de = STEM_ELEM[dayStem], te = STEM_ELEM[targetStem];
  const same = STEM_YY[dayStem] === STEM_YY[targetStem];
  if (de === te) return same ? '비견' : '겁재';
  if (SHENG[de] === te) return same ? '식신' : '상관';   // 내가 생함
  if (KE[de] === te) return same ? '편재' : '정재';       // 내가 극함
  if (KE[te] === de) return same ? '편관' : '정관';       // 나를 극함
  if (SHENG[te] === de) return same ? '편인' : '정인';    // 나를 생함
  return '';
}

// 지지의 십성 (정기 기준)
export function tenGodOfBranch(dayStem, branch) {
  return tenGodOfStem(dayStem, BRANCH_MAIN[branch]);
}

// 십성 → 그룹(오성)
export const TENGOD_GROUP = {
  비견: '비겁', 겁재: '비겁',
  식신: '식상', 상관: '식상',
  편재: '재성', 정재: '재성',
  편관: '관성', 정관: '관성',
  편인: '인성', 정인: '인성',
};

// ───────────────────────── 십이운성 ─────────────────────────
const TWELVE = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
// 장생지(화토동법: 戊=丙, 己=丁)
const CHANGSAENG = { 甲: '亥', 丙: '寅', 戊: '寅', 庚: '巳', 壬: '申', 乙: '午', 丁: '酉', 己: '酉', 辛: '子', 癸: '卯' };

export function twelveStage(dayStem, branch) {
  const start = BRANCHES.indexOf(CHANGSAENG[dayStem]);
  const yang = STEM_YY[dayStem] === '양';
  const bi = BRANCHES.indexOf(branch);
  let diff = yang ? bi - start : start - bi;
  diff = ((diff % 12) + 12) % 12;
  return TWELVE[diff];
}

// 십이운성의 기세(강/중/약) — 그 글자에 힘이 실렸는지 판단
export const STAGE_STRENGTH = {
  장생: '강', 관대: '강', 건록: '강', 제왕: '강',
  목욕: '중', 양: '중', 쇠: '중', 태: '중',
  병: '약', 사: '약', 묘: '약', 절: '약',
};

// ───────────────────────── 60갑자 인덱스 ─────────────────────────
export function ganzhiIndex(stem, branch) {
  // 천간(10)·지지(12)로 60갑자 인덱스 복원
  const s = STEMS.indexOf(stem), b = BRANCHES.indexOf(branch);
  for (let i = 0; i < 60; i++) {
    if (i % 10 === s && i % 12 === b) return i;
  }
  return -1;
}
export function ganzhiFromIndex(i) {
  i = ((i % 60) + 60) % 60;
  return { stem: STEMS[i % 10], branch: BRANCHES[i % 12] };
}

// ───────────────────────── 오행 분포(지장간 가중) ─────────────────────────
export function elementDistribution(pillars) {
  // pillars: { year:[s,b], month:[s,b], day:[s,b], hour:[s,b] }
  const score = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  const stems = [pillars.year[0], pillars.month[0], pillars.day[0], pillars.hour[0]];
  stems.forEach(s => { if (s) score[STEM_ELEM[s]] += 1; });
  // 지지: 지장간 일수비율, 월지는 1.5배 가중(월령)
  const branchEntries = [
    [pillars.year[1], 1], [pillars.month[1], 1.5], [pillars.day[1], 1], [pillars.hour[1], 1],
  ];
  branchEntries.forEach(([b, w]) => {
    if (!b) return;
    HIDDEN_STEMS[b].forEach(([hs, days]) => { score[STEM_ELEM[hs]] += (days / 30) * w; });
  });
  return score;
}

// 단순 글자 카운트(표면 8자) — 차트/오행 개수 표기용
export function simpleElementCount(pillars) {
  const count = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  ['year', 'month', 'day', 'hour'].forEach(k => {
    const [s, b] = pillars[k];
    if (s) count[STEM_ELEM[s]]++;
    if (b) count[BRANCH_ELEM[b]]++;
  });
  return count;
}

// ───────────────────────── 신강/신약 ─────────────────────────
export function strength(pillars) {
  const dayStem = pillars.day[0];
  const dayElem = STEM_ELEM[dayStem];
  const inElem = Object.keys(SHENG).find(k => SHENG[k] === dayElem); // 나를 생하는 오행(인성)
  const dist = elementDistribution(pillars);
  const total = Object.values(dist).reduce((a, b) => a + b, 0);
  const support = dist[dayElem] + dist[inElem];       // 비겁 + 인성
  const ratio = total ? support / total : 0;

  // 월령 득령(월지가 나를 돕는 오행이면 가점)
  const monthElem = BRANCH_ELEM[pillars.month[1]];
  const wolryeong = monthElem === dayElem || monthElem === inElem;

  let level;
  if (ratio >= 0.72) level = '극신강';
  else if (ratio >= 0.55) level = '신강';
  else if (ratio >= 0.42) level = wolryeong ? '신강' : '중화';
  else if (ratio >= 0.30) level = '신약';
  else level = '극신약';

  return { level, ratio, support, total, dayElem, inElem, wolryeong, dist };
}

// ───────────────────────── 용신(억부+조후 간이) ─────────────────────────
export function yongsin(pillars) {
  const st = strength(pillars);
  const dayElem = st.dayElem;
  const inElem = st.inElem;                                  // 인성
  const outElem = SHENG[dayElem];                            // 식상(내가 생)
  const wealthElem = KE[dayElem];                            // 재성(내가 극)
  const officerElem = Object.keys(KE).find(k => KE[k] === dayElem); // 관성(나를 극)

  // 조후 (한난조습) — 월지 계절로 한열을 조절. 분기들보다 먼저 계산해 둔다.
  const monthB = pillars.month[1];
  let johu = null, johuUrgent = false;
  if (['亥', '子', '丑'].includes(monthB) && st.dist['화'] < 1.6) {       // 겨울 → 따뜻한 화 필요
    johu = '화'; johuUrgent = (monthB === '子' || monthB === '丑');
  } else if (['巳', '午', '未'].includes(monthB) && st.dist['수'] < 1.6) { // 여름 → 시원한 수 필요
    johu = '수'; johuUrgent = (monthB === '午' || monthB === '未');
  } else if (['寅', '卯'].includes(monthB) && st.dist['화'] < 0.6) {      // 초봄 한기 → 화
    johu = '화';
  } else if (['申', '酉'].includes(monthB) && st.dist['화'] < 0.6 && st.dist['수'] > 2) {
    johu = '화';
  }

  const strong = st.level === '신강' || st.level === '극신강';
  let primary, helper, reason, method = '억부', cause = null; // cause: 힘이 한쪽으로 쏠린 원인 오행
  if (st.level === '중화') {
    // 균형 사주 — 억부 처방 대신 조후·보완 위주
    const weakest = ELEM_LIST.reduce((a, b) => (st.dist[a] <= st.dist[b] ? a : b));
    primary = johu || weakest;
    helper = Object.keys(SHENG).find(k => SHENG[k] === primary); // 용신을 생하는 오행
    reason = '나를 받쳐 주는 힘과 빼는 힘이 비슷하니, 계절의 균형을 맞추거나 가장 적은 기운을 보충하는 것이 좋습니다';
    method = '중화 보완';
  } else if (strong) {
    // 무엇 때문에 신강인가: 인성과다 vs 비겁과다
    const bijeop = st.dist[dayElem], inseong = st.dist[inElem];
    cause = inseong >= bijeop ? inElem : dayElem;
    if (inseong >= bijeop) {
      primary = wealthElem; helper = outElem;          // 인성과다 → 재성으로 인성 극, 식상이 재성을 생
      reason = '나를 도와주는 기운이 넘쳐서 힘이 센 편이니, 그 힘을 재물·활동으로 풀어내는 것이 좋습니다';
    } else {
      primary = officerElem; helper = wealthElem;       // 비겁과다 → 관성으로 비겁 극, 재성이 관성을 생(재생관)
      reason = '나와 같은 기운이 넘쳐서 힘이 센 편이니, 책임 있는 일을 맡고 결실을 만들어 기운을 풀어내는 것이 좋습니다';
    }
  } else {
    // 무엇 때문에 신약인가: 식상/재성/관성 중 최대 세력
    const out = st.dist[outElem], we = st.dist[wealthElem], off = st.dist[officerElem];
    const maxDrain = Math.max(out, we, off);
    if (off === maxDrain && off > 0) {
      cause = officerElem;
      primary = inElem; helper = dayElem;               // 관살과다 → 인성(살인상생)
      reason = '책임·압박의 기운이 강해 힘이 부치는 편이니, 배움과 윗사람의 도움으로 나를 받쳐주는 것이 좋습니다';
    } else if (we === maxDrain && we > 0) {
      cause = wealthElem;
      primary = dayElem; helper = inElem;               // 재다신약 → 비겁
      reason = '돈 들어올 자리는 많은데 감당할 힘이 부족한 편이니, 나와 같은 기운(자립심·협력자)으로 힘을 키우는 것이 좋습니다';
    } else {
      cause = outElem;
      primary = inElem; helper = dayElem;               // 식상과다 → 인성
      reason = '재능을 쏟아내느라 기운이 새는 편이니, 배움과 휴식으로 채우고 나를 받쳐주는 것이 좋습니다';
    }
  }

  // 조후가 시급한데 용신 체계에 없으면 희신으로 끌어올림
  if (johuUrgent && johu && johu !== primary && johu !== helper) helper = johu;

  // 살인상생: 원국 인성이 천간에 있고 뿌리도 있으면 관성의 압박을 받아 나에게 돌려준다
  const inRooted = ['year', 'month', 'hour'].some(k => STEM_ELEM[pillars[k][0]] === inElem)
    && Object.values(pillars).some(p => p && p[1] && HIDDEN_STEMS[p[1]].some(([hs]) => STEM_ELEM[hs] === inElem));

  return { primary, helper, johu, johuUrgent, reason, method, cause, inRooted, strong, level: st.level, detail: st };
}

// ───────────────────────── 격국(자평진전 간이 취격) ─────────────────────────
const NOKJI = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' }; // 건록(록지)
const WANGJI = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' }; // 양인(양간 왕지)

export function gyeokguk(pillars) {
  const dayStem = pillars.day[0];
  const monthBranch = pillars.month[1];
  const mainGod = tenGodOfBranch(dayStem, monthBranch); // 월지 정기 십성

  // 1) 월지가 일간의 록지/왕지면 투출과 무관하게 건록격/양인격 (비겁은 취격 대상이 아님)
  if (NOKJI[dayStem] === monthBranch)
    return { name: '건록격', baseGod: '비견', transparent: false, mainGod, monthBranch };
  if (WANGJI[dayStem] === monthBranch)
    return { name: '양인격', baseGod: '겁재', transparent: false, mainGod, monthBranch };

  // 2) 월지 지장간 투출 검사 — 정기(본기)→중기→여기 순. 비겁 투출은 건너뜀
  const topStems = [pillars.year[0], pillars.month[0], pillars.hour[0]]; // 일간 제외
  let chosen = null, chosenStem = null;
  for (const [hs] of [...HIDDEN_STEMS[monthBranch]].reverse()) {
    if (hs === dayStem) continue;
    const god = tenGodOfStem(dayStem, hs);
    if (god === '비견' || god === '겁재') continue;
    if (topStems.includes(hs)) { chosen = god; chosenStem = hs; break; }
  }
  const godForGyeok = chosen || mainGod;

  // 3) 투출 없이 월지 본기가 비겁이면(음간 겁재 본기 등) 월겁격
  const name = (godForGyeok === '비견' || godForGyeok === '겁재') ? '월겁격' : godForGyeok + '격';

  return { name, baseGod: godForGyeok, transparent: !!chosen, mainGod, monthBranch };
}

// ───────────────────────── 대운 ─────────────────────────
const YEAR_MS = 365.2425 * 86400000;
// UTC ms → KST 연·월·일
function kstParts(ms) {
  const t = new Date(ms + 9 * 3600000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
const ym = p => `${p.y}.${String(p.m).padStart(2, '0')}`;

export function computeDaeun(solar, pillars, gender, hh = 12, mi = 0, birthday = solar) {
  // solar + 시·분: 현행 표준시(UTC+9) 기준 출생 시각 — 절입시각과 비교한다. birthday: 만 나이를 셀 생일
  const yangYear = STEM_YY[pillars.year[0]] === '양';
  // 양남음녀 순행 / 음남양녀 역행
  const forward = (yangYear && gender === 'male') || (!yangYear && gender === 'female');
  const days = daysToNearestTerm(solar.year, solar.month, solar.day, hh, mi, forward);
  const exact = days / 3; // 3일 = 1년 (1일 = 4개월, 1시진 = 10일)
  // 대운 교체 시점 = 출생시각 + exact년. 표시(나이·연월)와 현재 대운 판정 모두 이 날짜에서 나온다.
  const birthMs = Date.UTC(solar.year, solar.month - 1, solar.day, hh - 9, mi);
  const startMs = birthMs + exact * YEAR_MS;
  const startYears = Math.floor(exact), startMonths = Math.min(11, Math.floor((exact - startYears) * 12));

  const dayStem = pillars.day[0];
  let gz = ganzhiIndex(pillars.month[0], pillars.month[1]);
  const list = [];
  for (let i = 0; i < 10; i++) {
    gz = forward ? gz + 1 : gz - 1;
    const { stem, branch } = ganzhiFromIndex(gz);
    const sMs = startMs + i * 10 * YEAR_MS, eMs = sMs + 10 * YEAR_MS;
    const sp = kstParts(sMs);
    const age = ageAt(birthday, new Date(Date.UTC(sp.y, sp.m - 1, sp.d, 12))); // 교체일 기준 만 나이
    list.push({
      age, endAge: age + 9,
      startMs: sMs, endMs: eMs, startYM: ym(sp),
      stem, branch,
      stemGod: tenGodOfStem(dayStem, stem),
      branchGod: tenGodOfBranch(dayStem, branch),
      stage: twelveStage(dayStem, branch),
    });
  }
  const startAge = list[0].age;
  return { forward, startAge, days, startExact: { years: startYears, months: startMonths, ym: ym(kstParts(startMs)) }, list };
}

// ───────────────────────── 세운(연운) ─────────────────────────
export function yearPillar(year) {
  const i = ((year - 4) % 60 + 60) % 60;
  return { stem: STEMS[i % 10], branch: BRANCHES[i % 12] };
}

export function computeSeun(pillars, fromYear, count = 10) {
  const dayStem = pillars.day[0];
  const out = [];
  for (let y = fromYear; y < fromYear + count; y++) {
    const { stem, branch } = yearPillar(y);
    out.push({
      year: y, stem, branch,
      stemGod: tenGodOfStem(dayStem, stem),
      branchGod: tenGodOfBranch(dayStem, branch),
      stage: twelveStage(dayStem, branch),
    });
  }
  return out;
}

// ───────────────────────── 월운(달마다) ─────────────────────────
// 달은 1일이 아니라 절입 시각에 바뀐다. refDate가 속한 달부터 count개.
// month·calYear는 그 달이 시작하는 양력 달, sajuYear는 그 달이 속한 사주의 해(1월에 시작하는 丑월은 전해)
export function computeWolun(pillars, ys, refDate, count = 13) {
  const dayStem = pillars.day[0], now = refDate.getTime();
  const at = n => termUTC(Math.floor(n / 12), n % 12); // n = 양력 연도 × 12 + 절 번호(소한=0)
  let n = (refDate.getUTCFullYear() + 1) * 12;
  while (at(n) > now) n--;
  return Array.from({ length: count }, (_, i) => {
    const k = (n + i) % 12, calYear = Math.floor((n + i) / 12), sajuYear = k === 0 ? calYear - 1 : calYear;
    const bi = TERMS[k].branchIdx;
    const stem = STEMS[((STEMS.indexOf(yearPillar(sajuYear).stem) % 5) * 2 + 2 + (bi - 2 + 12) % 12) % 10], branch = BRANCHES[bi];
    return {
      sajuYear, calYear, month: k + 1, term: TERMS[k].name, startMs: at(n + i), endMs: at(n + i + 1), current: i === 0,
      stem, branch,
      stemGod: tenGodOfStem(dayStem, stem),
      branchGod: tenGodOfBranch(dayStem, branch),
      stage: twelveStage(dayStem, branch),
      fortune: rateGanzhi(stem, branch, ys),
      meets: meetsOf(branch, pillars),
    };
  });
}
// 들어오는 지지가 내 일지·월지·연지와 부딪히거나 어울리는지
function meetsOf(branch, pillars) {
  const out = [], [d, m, y] = ['day', 'month', 'year'].map(k => pillars[k][1]);
  if (isChung(branch, d)) out.push('일지충'); else if (YUKHAP[branch + d]) out.push('일지합');
  if (isChung(branch, m)) out.push('월지충');
  if (isChung(branch, y)) out.push('연지충');
  return out;
}

// ───────────────────────── 운(運) 길흉 판정 ─────────────────────────
// 힘이 약한 사주 — 나를 돕는 인성·비겁은 늘 도움, 힘을 빼는 식상·재성·관성은 도움이 될 수 없다
function fortuneWhenWeak(elem, ys) {
  const { dayElem, inElem } = ys.detail;
  if (elem === ys.primary) return 2;
  if (elem === dayElem || elem === inElem) return 1.5;
  if (elem === ys.helper) return 0;             // 계절 보완으로는 필요하지만 힘은 빠진다 → 상쇄
  if (KE[elem] === ys.primary) return -2;       // 용신을 극함
  const f = elem === ys.cause ? -1.3 : -1;      // 순수한 간지면 '주의' — 신강에서 넘치는 기운을 더할 때와 같은 무게
  return KE[elem] === dayElem && ys.inRooted ? f + 0.75 : f;
}
// 오행 하나가 용신 체계에서 길한지
export function fortuneOfElement(elem, ys) {
  if (ys.detail && (ys.level === '신약' || ys.level === '극신약')) return fortuneWhenWeak(elem, ys);
  if (elem === ys.primary) return 2;          // 용신
  if (elem === ys.helper) return 1.5;         // 희신
  if (SHENG[elem] === ys.primary) return 1;   // 용신을 생함
  if (KE[elem] === ys.primary) return -2;     // 용신을 극함(기신)
  if (KE[elem] === ys.helper) return -1;      // 희신을 극함
  // 신강 사주에서 일간을 더 부조하는 운(비겁·인성)은 흉 방향 — 억부 일관성
  if (ys.strong && ys.detail) {
    if (elem === ys.detail.dayElem) return -1.5;
    if (elem === ys.detail.inElem) return -1;
  }
  return 0;
}

// 오행이 일간 기준 어떤 십성그룹인지 (합화 결과 판정용)
export function godGroupOfElement(dayStem, elem) {
  const de = STEM_ELEM[dayStem];
  if (elem === de) return '비겁';
  if (SHENG[de] === elem) return '식상';   // 내가 생함
  if (KE[de] === elem) return '재성';       // 내가 극함
  if (KE[elem] === de) return '관성';       // 나를 극함
  if (SHENG[elem] === de) return '인성';    // 나를 생함
  return '';
}

// 오행이 용신 체계에서 맡는 역할(용신/희신/기신/구신/평)
export function elemRole(elem, ys) {
  if (elem === ys.primary) return '용신';
  if (elem === ys.helper) return '희신';
  if (KE[elem] === ys.primary) return '기신';   // 용신을 극함
  if (KE[elem] === ys.helper && fortuneOfElement(elem, ys) < 0) return '구신'; // 희신을 극함
  return '';
}
// 간지(천간+지지)의 종합 길흉
export function rateGanzhi(stem, branch, ys) {
  const sf = fortuneOfElement(STEM_ELEM[stem], ys);
  const bf = fortuneOfElement(BRANCH_ELEM[branch], ys);
  const score = sf + bf * 1.2; // 지지(현실) 비중 약간 ↑
  let level, mark;
  if (score >= 3) { level = '대길'; mark = '◎'; }
  else if (score >= 1) { level = '길'; mark = '○'; }
  else if (score > -1) { level = '평'; mark = '–'; }
  else if (score > -3) { level = '주의'; mark = '△'; }
  else { level = '흉'; mark = '✕'; }
  return { score, level, mark };
}

// 만나이 (기준일 기준)
export function ageAt(solar, refDate) {
  let age = refDate.getFullYear() - solar.year;
  const m = refDate.getMonth() + 1, d = refDate.getDate();
  if (m < solar.month || (m === solar.month && d < solar.day)) age--;
  return age;
}

// ───────────────────────── 신살 ─────────────────────────
const CHEONEUL = { // 천을귀인 (일간 기준)
  甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'],
  乙: ['子', '申'], 己: ['子', '申'],
  丙: ['亥', '酉'], 丁: ['亥', '酉'],
  辛: ['寅', '午'], 壬: ['巳', '卯'], 癸: ['巳', '卯'],
};
// 삼합 그룹 기준 신살
const SAMHAP = { // 지지 → [도화, 역마, 화개]
  寅: ['卯', '申', '戌'], 午: ['卯', '申', '戌'], 戌: ['卯', '申', '戌'],
  申: ['酉', '寅', '辰'], 子: ['酉', '寅', '辰'], 辰: ['酉', '寅', '辰'],
  巳: ['午', '亥', '丑'], 酉: ['午', '亥', '丑'], 丑: ['午', '亥', '丑'],
  亥: ['子', '巳', '未'], 卯: ['子', '巳', '未'], 未: ['子', '巳', '未'],
};
const YANGIN = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' }; // 양인(양간)
const GWAEGANG = ['庚辰', '庚戌', '壬辰', '壬戌', '戊戌']; // 괴강
const BAEKHO = ['甲辰', '乙未', '丙戌', '丁丑', '戊辰', '壬戌', '癸丑']; // 백호

export function computeSinsal(pillars) {
  const dayStem = pillars.day[0];
  const allBranches = [pillars.year[1], pillars.month[1], pillars.day[1], pillars.hour[1]];
  const found = [];
  const add = (name, pos, desc) => found.push({ name, pos, desc });

  // 천을귀인
  const cheoneul = CHEONEUL[dayStem] || [];
  allBranches.forEach((b, i) => {
    if (cheoneul.includes(b)) add('천을귀인', POS[i], '어려울 때 도와주는 사람이 나타난다고 봅니다.');
  });

  // 도화/역마/화개 — 일지·연지 기준
  [['day', pillars.day[1]], ['year', pillars.year[1]]].forEach(([key, baseB]) => {
    const sam = SAMHAP[baseB];
    if (!sam) return;
    const [do_, yeok, hwa] = sam;
    allBranches.forEach((b, i) => {
      if (b === do_) add('도화살', POS[i], '사람의 눈길을 끄는 매력과 끼를 뜻합니다. 말이 나기 쉬우니 처신에 신경 쓰면 좋습니다.');
      if (b === yeok) add('역마살', POS[i], '이동과 변화가 많은 기운입니다. 한곳에 머물기보다 움직이는 일과 잘 맞습니다.');
      if (b === hwa) add('화개살', POS[i], '예술과 학문, 사색의 기운입니다. 혼자 있는 시간을 좋아합니다. 꽤 흔하게 붙는 이름입니다.');
    });
  });

  // 양인
  if (YANGIN[dayStem]) {
    allBranches.forEach((b, i) => {
      if (b === YANGIN[dayStem]) add('양인살', POS[i], '추진력과 결단력이 강합니다. 지나치면 다툼이 될 수 있어 속도를 조절하면 좋습니다.');
    });
  }

  // 괴강·백호 (일주 중심으로 표기, 각 주 확인)
  ['year', 'month', 'day', 'hour'].forEach((k, i) => {
    const gz = pillars[k][0] + pillars[k][1];
    if (GWAEGANG.includes(gz)) add('괴강살', POS[i], '머리가 좋고 이끄는 힘이 있습니다. 좋고 싫음이 분명한 편입니다.');
    if (BAEKHO.includes(gz)) add('백호살', POS[i], '강한 집중력과 전문성의 기운입니다. 급하게 움직일 때만 조심하면 됩니다.');
  });

  // 중복 제거
  const uniq = [];
  const seen = new Set();
  found.forEach(f => {
    const key = f.name + f.pos;
    if (!seen.has(key)) { seen.add(key); uniq.push(f); }
  });
  return uniq;
}
const POS = ['연주', '월주', '일주', '시주'];

// ───────────────────────── 합·충·형 ─────────────────────────
const STEM_HAP = { 甲: '己', 己: '甲', 乙: '庚', 庚: '乙', 丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '癸', 癸: '戊' };
const STEM_HAP_ELEM = { 甲己: '토', 乙庚: '금', 丙辛: '수', 丁壬: '목', 戊癸: '화' };
const STEM_CHUNG = { 甲: '庚', 庚: '甲', 乙: '辛', 辛: '乙', 丙: '壬', 壬: '丙', 丁: '癸', 癸: '丁' };
const YUKHAP = { 子丑: '토', 丑子: '토', 寅亥: '목', 亥寅: '목', 卯戌: '화', 戌卯: '화', 辰酉: '금', 酉辰: '금', 巳申: '수', 申巳: '수', 午未: '화', 未午: '화' };
const YUKCHUNG = [['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥']];
const SAMHAP3 = [['申', '子', '辰', '수', '子'], ['寅', '午', '戌', '화', '午'], ['巳', '酉', '丑', '금', '酉'], ['亥', '卯', '未', '목', '卯']];
const BANGHAP = [['寅', '卯', '辰', '목'], ['巳', '午', '未', '화'], ['申', '酉', '戌', '금'], ['亥', '子', '丑', '수']];
const SAMHYEONG = [['寅', '巳', '申', '지세지형(세력을 믿는 형)'], ['丑', '戌', '未', '무은지형(은혜를 잊는 형)']];
const JAHYEONG = ['辰', '午', '酉', '亥'];

function hapElem(a, b) { return STEM_HAP_ELEM[a + b] || STEM_HAP_ELEM[b + a]; }
function isChung(a, b) { return YUKCHUNG.some(([x, y]) => (a === x && b === y) || (a === y && b === x)); }

export function computeRelations(pillars, ys) {
  const stems = ['year', 'month', 'day', 'hour'].map(k => pillars[k][0]);
  const branches = ['year', 'month', 'day', 'hour'].map(k => pillars[k][1]);
  const dayStem = pillars.day[0];
  const rel = [];

  // 글자의 십성(일간 자신이면 '일간')과 용신 역할
  const godS = (g) => g === dayStem ? '일간' : tenGodOfStem(dayStem, g);
  const godB = (b) => tenGodOfBranch(dayStem, b);
  const roleS = (g) => ys ? elemRole(STEM_ELEM[g], ys) : '';
  const roleB = (b) => ys ? elemRole(BRANCH_ELEM[b], ys) : '';
  const grpOf = (el) => ys ? godGroupOfElement(dayStem, el) : '';

  // 천간 합/충 (전체 쌍) — layer:'천간'(심리·생각), positions로 궁위 추적
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    if (STEM_HAP[stems[i]] === stems[j]) {
      const he = hapElem(stems[i], stems[j]);
      rel.push({ kind: '합', type: '천간합', layer: '천간', glyphs: `${stems[i]}${stems[j]}`, where: `${POS[i]}·${POS[j]}`, positions: [i, j], result: he, good: true,
        gods: [godS(stems[i]), godS(stems[j])], roles: [roleS(stems[i]), roleS(stems[j])], hapGroup: grpOf(he) });
    }
    if (STEM_CHUNG[stems[i]] === stems[j])
      rel.push({ kind: '충', type: '천간충', layer: '천간', glyphs: `${stems[i]}${stems[j]}`, where: `${POS[i]}·${POS[j]}`, positions: [i, j], good: false,
        gods: [godS(stems[i]), godS(stems[j])], roles: [roleS(stems[i]), roleS(stems[j])] });
  }
  // 지지 육합/육충 — layer:'지지'(현실·사건)
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const a = branches[i], b = branches[j];
    if (YUKHAP[a + b]) rel.push({ kind: '합', type: '육합', layer: '지지', glyphs: `${a}${b}`, where: `${POS[i]}·${POS[j]}`, positions: [i, j], result: YUKHAP[a + b], good: true,
      gods: [godB(a), godB(b)], roles: [roleB(a), roleB(b)], hapGroup: grpOf(YUKHAP[a + b]) });
    if (isChung(a, b)) rel.push({ kind: '충', type: '지지충', layer: '지지', glyphs: `${a}${b}`, where: `${POS[i]}·${POS[j]}`, positions: [i, j], good: false,
      gods: [godB(a), godB(b)], roles: [roleB(a), roleB(b)] });
  }
  // 삼합·반합 (왕지 포함 2개 = 반합)
  SAMHAP3.forEach(([a, b, c, el, wang]) => {
    const set = [a, b, c];
    const have = set.filter(x => branches.includes(x));
    if (have.length === 3) rel.push({ kind: '합', type: '삼합', glyphs: `${a}${b}${c}`, where: '지지', result: el, good: true, strong: true, hapGroup: grpOf(el) });
    else if (have.length === 2 && have.includes(wang)) rel.push({ kind: '합', type: '반합', glyphs: have.join(''), where: '지지', result: el, good: true, hapGroup: grpOf(el) });
  });
  // 방합 (3개 완성만)
  BANGHAP.forEach(([a, b, c, el]) => {
    if ([a, b, c].every(x => branches.includes(x))) rel.push({ kind: '합', type: '방합', glyphs: `${a}${b}${c}`, where: '지지', result: el, good: true, strong: true, hapGroup: grpOf(el) });
  });
  // 삼형
  SAMHYEONG.forEach(([a, b, c, name]) => {
    if ([a, b, c].every(x => branches.includes(x))) rel.push({ kind: '형', type: '삼형', glyphs: `${a}${b}${c}`, where: '지지', desc: name, good: false });
  });
  // 子卯 상형
  if (branches.includes('子') && branches.includes('卯')) rel.push({ kind: '형', type: '상형', glyphs: '子卯', where: '지지', desc: '무례지형', good: false });
  // 자형 (같은 글자 2개 이상)
  JAHYEONG.forEach(x => { if (branches.filter(b => b === x).length >= 2) rel.push({ kind: '형', type: '자형', glyphs: `${x}${x}`, where: '지지', good: false }); });

  return rel;
}

// ───────────────────────── 오늘 일진 ─────────────────────────
export function computeToday(pillars, ys, refDate) {
  const t = refDate || new Date();
  const raw = calculateSaju(t.getFullYear(), t.getMonth() + 1, t.getDate(), 12, 0);
  const stem = raw.dayPillarHanja[0], branch = raw.dayPillarHanja[1];
  const dayStem = pillars.day[0];
  const myBranch = pillars.day[1], myYearBranch = pillars.year[1];
  // 오늘 지지와 내 일지/연지의 관계
  const interplay = [];
  if (isChung(branch, myBranch)) interplay.push('일지충(변동·이동·다툼 주의)');
  else if (YUKHAP[branch + myBranch]) interplay.push('일지합(인연·협력·안정)');
  if (isChung(branch, myYearBranch)) interplay.push('연지충');
  return {
    date: { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() },
    stem, branch,
    stemGod: tenGodOfStem(dayStem, stem),
    branchGod: tenGodOfBranch(dayStem, branch),
    stage: twelveStage(dayStem, branch),
    fortune: rateGanzhi(stem, branch, ys),
    interplay,
  };
}

// ───────────────────────── 궁합 (2인 비교) ─────────────────────────
export function compatibility(A, B) {
  const ae = STEM_ELEM[A.dayStem], be = STEM_ELEM[B.dayStem];

  // 1) 일간(나 자신) 관계 — 천간합이 최우선(궁합 최길 지표)
  let stemRel, stemScore, stemDesc;
  if (STEM_HAP[A.dayStem] === B.dayStem) {
    stemRel = '천간합 — 깊은 인연'; stemScore = 93;
    stemDesc = '두 사람의 일간이 서로 끌어당겨 하나로 묶이는 천간합을 이룹니다. 궁합에서 가장 길하게 보는 조합으로, 자석처럼 끌리는 인연입니다.';
  } else if (ae === be) {
    stemRel = '비슷한 기질'; stemScore = 72;
    stemDesc = '두 사람의 타고난 기운이 같아 가치관과 성향이 비슷합니다. 친구처럼 편하지만, 닮은 만큼 고집이 부딪힐 수 있습니다.';
  } else if (SHENG[be] === ae) {
    stemRel = '상대가 나를 북돋아 줌'; stemScore = 83;
    stemDesc = '상대의 기운이 나를 북돋아 줍니다. 상대에게 받고 기대게 되는, 편안하고 보살핌받는 인연입니다.';
  } else if (SHENG[ae] === be) {
    stemRel = '내가 상대를 북돋아 줌'; stemScore = 83;
    stemDesc = '내 기운이 상대를 살려 줍니다. 내가 베풀고 이끄는 사이로, 헌신적이지만 한쪽으로만 기울지 않게 균형이 필요합니다.';
  } else if (KE[be] === ae) {
    stemRel = '상대가 나를 누르는 편'; stemScore = 57;
    stemDesc = '상대에게 끌리면서도 약간의 긴장이 흐릅니다. 적당하면 좋은 자극이 되지만, 과하면 눌리는 느낌을 받을 수 있습니다.';
  } else {
    stemRel = '내가 상대를 이끄는 편'; stemScore = 57;
    stemDesc = '내가 주도하는 사이입니다. 상대를 이끌되, 배려가 없으면 상대가 답답해할 수 있습니다.';
  }

  // 2) 일지(배우자궁) 합·충
  const aB = A.pillars.day[1], bB = B.pillars.day[1];
  const _ai = BRANCHES.indexOf(aB), _bi = BRANCHES.indexOf(bB);
  const _HAPIDX = { '0,1': '토', '2,11': '목', '3,10': '화', '4,9': '금', '5,8': '수', '6,7': '화' };
  const hap = _HAPIDX[[_ai, _bi].sort((x, y) => x - y).join(',')] || null;
  const chung = Math.abs(_ai - _bi) === 6;
  let branchRel, branchScore, branchDesc;
  if (hap) {
    branchRel = '마음 자리가 딱 맞음'; branchScore = 92;
    branchDesc = '배우자 자리가 서로 잘 맞습니다. 함께 있으면 안정되고 끌어당기는 힘이 강합니다.';
  } else if (chung) {
    branchRel = '마음 자리가 부딪힘'; branchScore = 42;
    branchDesc = '배우자 자리가 서로 부딪힙니다. 강하게 끌리지만 다툼·변동이 잦으니, 서로의 공간을 존중하는 노력이 필요합니다.';
  } else if (aB === bB) {
    branchRel = '생활 코드가 같음'; branchScore = 72;
    branchDesc = '배우자 자리가 같아 생활 습관·취향이 잘 맞습니다.';
  } else if (SAMHAP3.some(g => g.slice(0, 3).includes(aB) && g.slice(0, 3).includes(bB) && (aB === g[4] || bB === g[4]))) {
    branchRel = '마음 자리가 잘 통함'; branchScore = 78;
    branchDesc = '배우자 자리가 같은 방향으로 어울립니다(반합). 생각과 생활의 방향이 잘 통하는 편입니다.';
  } else if ((aB === '子' && bB === '卯') || (aB === '卯' && bB === '子')) {
    branchRel = '마음 자리가 예민함'; branchScore = 54;
    branchDesc = '배우자 자리가 서로 예민하게 만나는 모양입니다(형). 가까울수록 말과 예의를 챙기면 좋습니다.';
  } else {
    branchRel = '무난함'; branchScore = 64;
    branchDesc = '배우자 자리끼리 뚜렷한 합이나 충은 없습니다. 무난하고 담담한 관계로 봅니다.';
  }

  // 3) 오행 보완 (서로의 부족을 채워주는가)
  const aZero = ELEM_LIST.filter(e => A.elementCount[e] === 0);
  const bZero = ELEM_LIST.filter(e => B.elementCount[e] === 0);
  const bFillsA = aZero.filter(e => B.elementCount[e] >= 2);
  const aFillsB = bZero.filter(e => A.elementCount[e] >= 2);
  // 없는 기운이라도 받는 사람에게 도움이 되는 기운일 때만 채워 주는 것으로 친다
  const fills = [...bFillsA.map(e => fortuneOfElement(e, A.yongsin)), ...aFillsB.map(e => fortuneOfElement(e, B.yongsin))];
  const complementCount = fills.filter(f => f > 0).length, burdenCount = fills.filter(f => f < 0).length;
  const complementScore = Math.max(20, Math.min(95, 48 + complementCount * 18 - burdenCount * 10));

  // 4) 십성(서로에게 어떤 존재인가)
  const aToB = tenGodOfStem(A.dayStem, B.dayStem); // 나(A) 기준 상대(B)
  const bToA = tenGodOfStem(B.dayStem, A.dayStem); // 상대(B) 기준 나(A)

  // 남녀 배우자성 매칭(A남↔B녀 등)
  let spouseMatch = false, spouseDesc = '';
  const aSpouse = A.gender === 'male' ? '재성' : '관성';
  const bSpouse = B.gender === 'male' ? '재성' : '관성';
  if (TENGOD_GROUP[aToB] === aSpouse && TENGOD_GROUP[bToA] === bSpouse) {
    spouseMatch = true;
    spouseDesc = '서로가 서로에게 자연스러운 이성으로 작용하는, 부부 인연이 깊은 조합입니다.';
  } else if (TENGOD_GROUP[aToB] === aSpouse || TENGOD_GROUP[bToA] === bSpouse) {
    spouseDesc = '한쪽에게 상대가 자연스러운 이성으로 작용해, 이성으로서의 끌림이 있는 인연입니다.';
  }

  const adults = A.curAge >= 19 && B.curAge >= 19;
  const score = Math.round(stemScore * 0.32 + branchScore * 0.4 + complementScore * 0.28 + (spouseMatch && adults ? 4 : 0));

  return {
    score: Math.max(20, Math.min(98, score)),
    stem: { rel: stemRel, score: stemScore, desc: stemDesc },
    branch: { rel: branchRel, score: branchScore, desc: branchDesc },
    complement: { count: complementCount, burden: burdenCount, bFillsA, aFillsB, score: complementScore },
    sipseong: { aToB, bToA, spouseMatch, spouseDesc },
  };
}

// 시두법 — 일간별 子시 천간 시작 인덱스
const HOUR_STEM_START = { 甲: 0, 己: 0, 乙: 2, 庚: 2, 丙: 4, 辛: 4, 丁: 6, 壬: 6, 戊: 8, 癸: 8 };

// 시각 미상 민감도 — 12개 시주를 모두 대입해 신강약·용신·격국이 유지되는지 본다.
// base: 시주를 뺀 3주 결론. stable: 12개 시주 모두 base와 같은 결론이면 true.
export function hourSensitivity(pillars) {
  const dayStem = pillars.day[0];
  const base3 = { ...pillars, hour: [null, null], hourUnknown: true };
  const base = { strength: strength(base3).level, yongsin: yongsin(base3).primary, gyeokguk: gyeokguk(base3).name };
  const tally = { strength: {}, yongsin: {}, gyeokguk: {} };
  for (let k = 0; k < 12; k++) {
    const hp = { ...pillars, hour: [STEMS[(HOUR_STEM_START[dayStem] + k) % 10], BRANCHES[k]] };
    const r = { strength: strength(hp).level, yongsin: yongsin(hp).primary, gyeokguk: gyeokguk(hp).name };
    for (const key of Object.keys(r)) tally[key][r[key]] = (tally[key][r[key]] || 0) + 1;
  }
  const out = {};
  for (const key of Object.keys(tally)) {
    const values = Object.entries(tally[key]).sort((a, b) => b[1] - a[1]).map(([v, n]) => ({ value: v, count: n }));
    out[key] = { base: base[key], values, stable: values.length === 1 && values[0].value === base[key] };
  }
  return out;
}

// ───────────────────────── 출생 시각 보정 ─────────────────────────
// 서머타임 시행 기간 [시작 연·월·일·시, 끝 연·월·일·시(미포함)] — 벽시계 기준.
// 시작 시각의 1시간은 시계에 없던 시각(gap), 끝나기 직전 1시간은 두 번 있었던 시각(twice)이다.
const DST = [
  [[1948, 6, 1, 0], [1948, 9, 13, 0]], [[1949, 4, 3, 0], [1949, 9, 11, 0]], [[1950, 4, 1, 0], [1950, 9, 10, 0]],
  [[1951, 5, 6, 0], [1951, 9, 9, 0]], [[1955, 5, 5, 0], [1955, 9, 9, 0]], [[1956, 5, 20, 0], [1956, 9, 30, 0]],
  [[1957, 5, 5, 0], [1957, 9, 22, 0]], [[1958, 5, 4, 0], [1958, 9, 21, 0]], [[1959, 5, 3, 0], [1959, 9, 20, 0]],
  [[1960, 5, 1, 0], [1960, 9, 18, 0]], [[1987, 5, 10, 2], [1987, 10, 11, 3]], [[1988, 5, 8, 2], [1988, 10, 9, 3]],
].map(([a, b]) => [Date.UTC(a[0], a[1] - 1, a[2], a[3]), Date.UTC(b[0], b[1] - 1, b[2], b[3])]);
const LON_MIN = 32; // 서울(동경 127도)과 표준 자오선(135도)의 차이
const parts = ms => { const t = new Date(ms); return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate(), hour: t.getUTCHours(), minute: t.getUTCMinutes() }; };

// 벽시계 시각에서 용도가 다른 세 시각을 뽑는다. 하나로 합치면 날짜가 잘못 넘어간다.
//   std   당시 표준시(벽시계 − 서머타임) → 일주의 날짜. 날짜는 이 시계의 0시에 바뀐다.
//   kst   현행 표준시 UTC+9로 환산 → 절기(연주·월주·대운) 비교
//   solar 서울 평균 태양시 → 시주
export function correctTime(y, m, d, h, mi) {
  const wall = Date.UTC(y, m - 1, d, h, mi), HOUR = 3600000;
  const day = Date.UTC(y, m - 1, d);
  const tz830 = (day >= Date.UTC(1908, 3, 1) && day < Date.UTC(1912, 0, 1)) || (day >= Date.UTC(1954, 2, 21) && day < Date.UTC(1961, 7, 10));
  let dst = 0, edge = null;
  for (const [a, b] of DST) {
    if (wall >= a && wall < a + HOUR) edge = 'gap';           // 시계에 없던 시각 → 표준시로 적은 것으로 본다
    else if (wall >= a && wall < b) { dst = 60; if (wall >= b - HOUR) edge = 'twice'; } // 겹치면 먼저 온 쪽
  }
  const stdMs = wall - dst * 60000, kstMs = stdMs + (tz830 ? 30 : 0) * 60000, solarMs = kstMs - LON_MIN * 60000;
  const std = parts(stdMs), solar = parts(solarMs);
  const inHour = ((solar.hour + 1) % 2) * 60 + solar.minute; // 시(時)가 시작된 뒤 지난 분
  return {
    dst, edge, tz830, std, kst: parts(kstMs), solar,
    shift: Math.round((wall - solarMs) / 60000),
    toNext: 120 - inHour, fromPrev: inHour,
    midnight: solar.hour === 23 ? (std.hour === 23 ? 'before' : 'after') : null, // 일주 기준이 학파마다 갈리는 구간
  };
}

// 일주 — 달력 날짜로 60갑자를 직접 센다
function dayPillarOf(y, m, d) {
  const n = Math.round(Date.UTC(y, m - 1, d) / 86400000);
  const i = ((n - 11215 + 12) % 60 + 60) % 60; // 2000-09-15 = 丙子(12)
  return [STEMS[i % 10], BRANCHES[i % 12]];
}
// 시주 — 태양시로 시(時)를 정하고 시두법으로 천간을 뽑는다. 밤 자시(아직 0시 전)는 다음 날 자시의 천간을 쓴다.
function hourPillarOf(dayStem, t) {
  const S = Math.floor((t.solar.hour + 1) / 2) % 12;
  return [STEMS[(HOUR_STEM_START[dayStem] + S + (t.midnight === 'before' ? 2 : 0)) % 10], BRANCHES[S]];
}

// 음력 달의 길이 — 라이브러리의 '다음 달 1일' 양력 날짜에서 역산 (달 첫날 데이터는 신뢰)
// 그 해 그 달에 윤달이 있으면 윤달 1일의 양력 날짜, 없으면 null
export function leapMonthStart(y, m) {
  try { return lunarToSolar(y, m, 1, true).solar; } catch (e) { return null; }
}

function lunarMonthLength(y, m, leap) {
  const first = lunarToSolar(y, m, 1, leap).solar;
  const firstMs = Date.UTC(first.year, first.month - 1, first.day);
  const cands = [];
  if (!leap) cands.push([y, m, true]);            // 같은 달의 윤달이 있으면 그것이 다음 달
  cands.push(m < 12 ? [y, m + 1, false] : [y + 1, 1, false]);
  for (const [yy, mm, ll] of cands) {
    try {
      const n = lunarToSolar(yy, mm, 1, ll).solar;
      return Math.round((Date.UTC(n.year, n.month - 1, n.day) - firstMs) / 86400000);
    } catch (e) { /* 그 달이 없으면 다음 후보 */ }
  }
  return 30; // 지원 범위 끝(2050-12)이라 다음 달을 알 수 없을 때 — 보수적으로 30일 허용
}

// ───────────────────────── 통합 계산 ─────────────────────────
export function buildChart({ year, month, day, hour, minute, isLunar, isLeap, gender, hourUnknown }) {
  let sy = year, sm = month, sd = day;
  if (isLunar) {
    if (isLeap && !leapMonthStart(year, month)) throw new Error(`${year}년에는 윤${month}월이 없습니다. 평달로 바꿔 다시 눌러 주세요.`);
    let s;
    try { s = lunarToSolar(year, month, day, isLeap); }
    catch (e) {
      // 없는 날짜(예: 음력 2024-1-30, 그 달은 29일까지)는 거부하고,
      // 만세력 데이터 구멍(예: 음력 1956-11-30, 실제로 존재)만 같은 달 1일 + 일수로 보정
      if (day < 1 || day > 30) throw new Error(`음력 날짜가 올바르지 않습니다: ${day}일`);
      const len = lunarMonthLength(year, month, isLeap);
      if (day > len) throw new Error(`존재하지 않는 음력 날짜입니다. ${year}년 ${isLeap ? '윤' : ''}${month}월은 ${len}일까지입니다.`);
      const base = lunarToSolar(year, month, 1, isLeap);
      const t = new Date(base.solar.year, base.solar.month - 1, base.solar.day + (day - 1));
      s = { solar: { year: t.getFullYear(), month: t.getMonth() + 1, day: t.getDate() } };
    }
    sy = s.solar.year; sm = s.solar.month; sd = s.solar.day;
  }
  // 시간 미상이면 정오로 두고 시각 보정은 하지 않는다
  const time = hourUnknown ? null : correctTime(sy, sm, sd, hour, minute);
  const k9 = time ? time.kst : { year: sy, month: sm, day: sd, hour: 12, minute: 0 };
  const std = time ? time.std : k9;
  const dayP = dayPillarOf(std.year, std.month, std.day);
  const hourP = time ? hourPillarOf(dayP[0], time) : [STEMS[(HOUR_STEM_START[dayP[0]] + 6) % 10], '午'];
  if (time && time.midnight) {
    const o = parts(Date.UTC(std.year, std.month - 1, std.day + (time.midnight === 'before' ? 1 : -1)));
    time.altDay = dayPillarOf(o.year, o.month, o.day);
  }

  // 년주·월주는 절입 '시각'(분 단위) 기준으로 재산출 — 라이브러리는 일 단위 경계라
  // 절기 경계일 출생 사주가 틀어진다.
  const ym = sajuYearMonth(k9.year, k9.month, k9.day, k9.hour, k9.minute);
  const yStem = STEMS[((ym.sajuYear - 4) % 10 + 10) % 10];
  const yBranch = BRANCHES[((ym.sajuYear - 4) % 12 + 12) % 12];
  const inwolStemIdx = (STEMS.indexOf(yStem) % 5) * 2 + 2;   // 연두법: 그 해 寅월의 천간
  const mOffset = (ym.monthBranchIdx - 2 + 12) % 12;          // 寅=0 … 丑=11
  const mStem = STEMS[(inwolStemIdx + mOffset) % 10];
  const mBranch = BRANCHES[ym.monthBranchIdx];

  const pillars = {
    year: [yStem, yBranch],
    month: [mStem, mBranch],
    day: dayP,
    hour: hourP,
  };
  const solar = { year: sy, month: sm, day: sd }; // 태어난 날(당시 달력) — 나이는 이 날짜로 센다
  const dayStem = pillars.day[0];

  // 시간 미상이면 시주를 '계산'에서 제외한 3주 명식 사용 — 가짜 정오 시주가
  // 오행·신강약·용신·격국·신살·합충을 왜곡하는 것을 방지. 표시(pillarInfo)는 유지.
  const calcPillars = hourUnknown ? { ...pillars, hour: [null, null], hourUnknown: true } : pillars;

  // 각 기둥 분석 (표시용 — 시간 미상 시주도 참고용으로 보여줌)
  const pillarInfo = {};
  ['year', 'month', 'day', 'hour'].forEach(k => {
    const [s, b] = pillars[k];
    pillarInfo[k] = {
      stem: s, branch: b,
      stemKo: STEM_KO[s], branchKo: BRANCH_KO[b],
      stemElem: STEM_ELEM[s], branchElem: BRANCH_ELEM[b],
      stemGod: k === 'day' ? '일간(我)' : tenGodOfStem(dayStem, s),
      branchGod: tenGodOfBranch(dayStem, b),
      stage: twelveStage(dayStem, b),
      stageLevel: STAGE_STRENGTH[twelveStage(dayStem, b)],
      hidden: HIDDEN_STEMS[b].map(([hs]) => hs),
    };
  });

  // 십성 분포 카운트(일간 제외 천간 + 지지정기, 시간 미상 시 시주 제외)
  const godCount = {};
  ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'].forEach(g => godCount[g] = 0);
  ['year', 'month', 'hour'].forEach(k => { const s = calcPillars[k][0]; if (s) godCount[tenGodOfStem(dayStem, s)]++; });
  ['year', 'month', 'day', 'hour'].forEach(k => { const b = calcPillars[k][1]; if (b) godCount[tenGodOfBranch(dayStem, b)]++; });

  const groupCount = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
  Object.entries(godCount).forEach(([g, c]) => { groupCount[TENGOD_GROUP[g]] += c; });

  const st = strength(calcPillars);
  const ys = yongsin(calcPillars);
  const gg = gyeokguk(calcPillars);
  const sinsal = computeSinsal(calcPillars);
  const daeun = computeDaeun(k9, pillars, gender, k9.hour, k9.minute, solar);
  const today = new Date();
  const curAge = ageAt(solar, today);
  // 세운은 1월 1일이 아니라 입춘에 바뀜 — 오늘이 속한 '사주년' 기준으로 시작
  const wolun = computeWolun(calcPillars, ys, today), curSajuYear = wolun[0].sajuYear;
  const seun = computeSeun(pillars, curSajuYear, 11);

  // 대운·세운에 길흉 등급 부여
  daeun.list.forEach(d => { d.fortune = rateGanzhi(d.stem, d.branch, ys); });
  seun.forEach(s => { s.fortune = rateGanzhi(s.stem, s.branch, ys); });
  // 현재 대운 인덱스
  daeun.currentIdx = daeun.list.findIndex(d => today.getTime() >= d.startMs && today.getTime() < d.endMs);

  const relations = computeRelations(calcPillars, ys);
  const todayLuck = computeToday(calcPillars, ys, today);
  const hourSens = hourUnknown ? hourSensitivity(pillars) : null;

  // 절입 경계 근접 경고 — 절입시각 계산 오차(KASI 대조 1분 이내)와 출생시각 기록 오차로 년주·월주가 바뀔 수 있는 구간
  let termWarning = null, termDayWarning = false;
  if (!hourUnknown) {
    const nearMin = Math.round(Math.min(
      daysToNearestTerm(k9.year, k9.month, k9.day, k9.hour, k9.minute, true),
      daysToNearestTerm(k9.year, k9.month, k9.day, k9.hour, k9.minute, false)) * 1440);
    if (nearMin <= 5) termWarning = nearMin;
  } else {
    // 시간 미상인데 그날이 절기(입춘 등) 당일이면, 출생 시각에 따라 년주·월주 자체가 달라짐
    if (daysToNearestTerm(sy, sm, sd, 0, 0, true) < 1) termDayWarning = true;
  }

  return {
    solar, pillars, time, pillarInfo, dayStem,
    elementCount: simpleElementCount(calcPillars),
    elementDist: elementDistribution(calcPillars),
    godCount, groupCount,
    strength: st, yongsin: ys, gyeokguk: gg, sinsal,
    daeun, seun, wolun, curAge, curSajuYear, gender,
    relations, todayLuck, termWarning, termDayWarning,
    hourSensitivity: hourSens,
    today,
  };
}
