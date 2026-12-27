// saju_text.mjs
// 명식 계산 결과(saju_engine)를 받아 사람이 읽는 해설 텍스트를 생성한다.
// 종합 / 재물·직업·연애·건강운 / 과거·올해·향후10년 / 오늘 / 합충형 / 궁합.
// 기본 화면은 쉬운 문장(plain.mjs, 달마다의 흐름은 plain_month.mjs)만 쓰고, 용어와 근거는 접어 둔 칸에 싣는다.

import { STEMS, BRANCHES, STEM_KO, BRANCH_KO, BRANCH_ANIMAL, ELEM_HANJA, STEM_ELEM, BRANCH_ELEM, KE, TENGOD_GROUP, compatibility, godGroupOfElement, fortuneOfElement, ageAt } from './saju_engine.mjs?v=17';
import { buildJudgments, scoreOf } from './judgments.mjs?v=4';
import { dayMasterDescriptions } from './saju_descriptions.mjs?v=11';
import { bandOf, LEVEL_EASY, STEM_EASY, STRENGTH_EASY, ELEM_WORD, ELEM_LIFE, YEAR_TODO, plainOf, yearMix, themeText, dayTip } from './plain.mjs?v=4';
import { monthLead, monthTheme, monthWord, monthMeet } from './plain_month.mjs?v=1';

// 십성(10가지 기운)을 한 단어 쉬운 말로
const GOD_EASY = {
  비견: '자립심', 겁재: '경쟁심·추진력', 식신: '표현·재능', 상관: '끼·표현력',
  편재: '사업·재물', 정재: '안정적 재물', 편관: '추진·결단', 정관: '명예·책임',
  편인: '직관·아이디어', 정인: '공부·도움복',
};
const godEasy = (g) => GOD_EASY[g] || g;
// 그룹(5가지)을 쉬운 말로
const GRP_EASY = { 비겁: '자립심과 경쟁심', 식상: '표현력과 재능', 재성: '재물과 활동력', 관성: '명예와 책임감', 인성: '배움과 포용력' };
// 오행 이미지
const ELEM_IMG = { 목: '나무', 화: '불', 토: '흙', 금: '쇠·바위', 수: '물' };
// 받침 유무로 조사 선택
export const jo = (w, a, b) => { const ch = w.charCodeAt(w.length - 1); return ch >= 0xac00 && ch <= 0xd7a3 && (ch - 0xac00) % 28 ? a : b; };
// 가장 많은 오행이 '나'에게 어떤 쪽인지 — 많은 오행 ≠ 좋은 오행임을 설명
const GRP_EFFECT = { 식상: '내 힘을 밖으로 빼 가는', 재성: '내 힘을 쓰게 만드는', 관성: '나를 누르는', 인성: '나를 길러 주는', 비겁: '나와 같은' };

// ───────────────────────── 데이터 ─────────────────────────
export const TENGOD_INFO = {
  비견: { key: '자립심이 강하고 주관이 뚜렷한', job: '전문직·프리랜서·동업처럼 남에게 휘둘리지 않는 일', personality: '자존감이 높고 독립적이며 주관이 뚜렷합니다.', excess: '고집이 세지고 재물을 두고 경쟁이 생기기 쉽습니다.' },
  겁재: { key: '승부욕 있고 활동적인', job: '영업·사업·스포츠·투자처럼 경쟁이 있는 일', personality: '승부욕과 추진력이 강하고 활동적입니다.', excess: '무리한 투자·동업 갈등으로 손실이 나기 쉽습니다.' },
  식신: { key: '느긋하고 재주가 많은', job: '연구·요리·교육·기술·콘텐츠 만드는 일', personality: '낙천적이고 한 분야를 깊이 파는 재능이 있습니다.', excess: '편해지면 나태해져 추진력이 떨어질 수 있습니다.' },
  상관: { key: '표현력 좋고 자유로운', job: '강연·방송·예술·영업·전문기술', personality: '표현력과 끼가 뛰어나고 머리 회전이 빠릅니다.', excess: '틀을 거부해 구설·시비를 부를 수 있습니다.' },
  편재: { key: '활동적이고 통이 큰', job: '사업·무역·투자·유통·영업', personality: '돈의 흐름을 읽는 감각이 좋고 사람을 잘 다룹니다.', excess: '돈과 이성 문제로 분주해지기 쉽습니다.' },
  정재: { key: '성실하고 알뜰한', job: '회계·금융·관리·실무·자산운용', personality: '성실하고 꼼꼼하며 신용을 지킵니다.', excess: '지나치게 아끼거나 돈에 얽매일 수 있습니다.' },
  편관: { key: '카리스마 있고 추진력이 강한', job: '군인·경찰·검찰·정치·외과·위기관리', personality: '강한 추진력과 위기 돌파력, 카리스마가 있습니다.', excess: '압박감·사고·구설에 시달릴 수 있습니다.' },
  정관: { key: '반듯하고 책임감이 강한', job: '공무원·대기업·법무·행정·관리직', personality: '반듯하고 책임감이 강하며 규율을 지킵니다.', excess: '원칙에 갇혀 융통성이 떨어질 수 있습니다.' },
  편인: { key: '독특하고 직관이 뛰어난', job: '종교·역학·의료·예술·연구·기술', personality: '남다른 통찰과 순발력이 뛰어납니다.', excess: '변덕·고독이 생기고 끝맺음이 약할 수 있습니다.' },
  정인: { key: '따뜻하고 배움을 좋아하는', job: '교육·연구·행정·자격증 전문직', personality: '배움을 좋아하고 수용적이며 보살피는 마음이 큽니다.', excess: '생각만 많고 실행이 느려질 수 있습니다.' },
};

export const ELEM_INFO = {
  목: { nature: '어질고 성장하는 기운', organ: '간·쓸개, 신경·근육, 눈', excess: '스트레스와 근육 긴장', lack: '결단력·추진력이 떨어지기 쉬움' },
  화: { nature: '예의 바르고 열정적인 기운', organ: '심장과 혈관, 마음', excess: '수면과 혈압, 조급한 마음', lack: '순환이 약하고 의욕이 떨어지기 쉬움' },
  토: { nature: '믿음직하고 포용하는 기운', organ: '비장·위장 등 소화기', excess: '소화와 체중', lack: '소화력이 약하고 잔걱정이 많아지기 쉬움' },
  금: { nature: '의리 있고 결단력 있는 기운', organ: '폐·대장, 호흡기·피부', excess: '호흡기와 피부, 예민함', lack: '숨과 피부가 건조하고 환절기를 타기 쉬움' },
  수: { nature: '지혜롭고 유연한 기운', organ: '콩팥·방광, 호르몬, 뼈', excess: '붓기와 몸이 차가워지는 것', lack: '체력이 떨어지기 쉬움' },
};

// 격국 = 타고난 '그릇·역할'
export const GYEOKGUK_INFO = {
  식신격: '한 분야를 꾸준히 파면 전문성과 먹고사는 복이 따르는 그릇입니다. 연구·표현에 강합니다.',
  상관격: '재능과 표현력이 무기인 그릇입니다. 전문기술·예술·말솜씨로 두각을 냅니다.',
  정재격: '성실하게 차근차근 모으는 데 강한 그릇입니다. 안정적인 돈 관리에 능합니다.',
  편재격: '활동 범위가 넓고 큰돈을 다루는 그릇입니다. 사업·투자에 어울립니다.',
  정관격: '조직과 공직에서 신뢰와 자리를 얻는 그릇입니다. 반듯하고 책임감이 강합니다.',
  편관격: '결단력과 카리스마로 위기를 다루는 그릇입니다. 전문직·관리에 강합니다.',
  정인격: '배움과 명예, 자격증으로 길을 여는 그릇입니다.',
  편인격: '남다른 감각과 순발력이 무기인 그릇입니다. 독창적 전문성이 강점입니다.',
  건록격: '스스로의 힘으로 일어서는 그릇입니다. 자수성가하며 실력으로 인정받습니다.',
  양인격: '기운이 강하고 밀어붙이는 힘이 센 그릇입니다. 기술·전문직에 어울립니다.',
  월겁격: '내 기운과 동료의 기운이 강한 그릇입니다. 경쟁 속에서 스스로 일어서되, 동업·분배는 신중해야 합니다.',
};

// 십이운성 = 그 시기 '나의 기운 세기' 단계
export const STAGE_INFO = {
  장생: '새로 솟아나는 기운, 시작과 도움을 받는 때', 목욕: '아직 서툴고 변동이 많은 때', 관대: '제법 무르익어 자기 목소리를 내는 때', 건록: '홀로 서서 성취를 이루는 때',
  제왕: '기운이 가장 강한 절정의 때', 쇠: '정점을 지나 안정과 내실을 다지는 때', 병: '활동력이 떨어져 재정비하는 때', 사: '기운이 가라앉아 조용한 때',
  묘: '갈무리하고 쉬어가는 때', 절: '한번 끊고 새로 준비하는 때', 태: '새 기운이 잉태되는 때', 양: '차근차근 자라나는 때',
};

// ───────────────────────── 궁위(자리)·육친(가족) ─────────────────────────
// 네 기둥이 각각 맡는 인생 영역과 시기
const GUNG = {
  year: { name: '연주', label: '뿌리·집안 자리', life: '조상·부모 윗대와 어린 시절(0~20세 무렵), 타고난 환경과 사회적 뿌리' },
  month: { name: '월주', label: '사회·부모 자리', life: '부모·형제와 한창때(20~40대), 직장과 사회활동의 핵심 무대' },
  day: { name: '일주', label: '나·배우자 자리', life: '나 자신과 배우자, 가정, 인생의 중심(중년기)' },
  hour: { name: '시주', label: '자식·말년 자리', life: '자식과 아랫사람, 노년기(60세~), 미래의 꿈과 결실' },
};
// 십성이 뜻하는 가족(성별에 따라 달라지는 것 위주)
function familyOf(god, male, kid) {
  const m = {
    비견: '형제·친구', 겁재: '형제·경쟁자',
    식신: male ? '아랫사람·제자' : '자식', 상관: male ? '아랫사람·제자' : '자식',
    편재: '아버지', 정재: male ? '아내' : '재물',
    편관: male ? '자식' : '애인', 정관: male ? '자식' : '남편',
    편인: '어머니 쪽 어른', 정인: '어머니',
  };
  const kidMap = { 식신: '동생·후배', 상관: '동생·후배', 정재: '용돈·물건', 편관: '선생님·윗사람', 정관: '선생님·윗사람' };
  return (kid && kidMap[god]) || m[god] || '';
}
const wa = (s) => s + jo(s, '과', '와');
const eunneun = (s) => s + jo(s, '은', '는');
const iga = (s) => s + jo(s, '이', '가');
// 이어지는 해는 묶는다: 2026·2027·2032·2033·2034 → 2026~2027년, 2032~2034년
const yearSpan = (ys) => ys.reduce((g, y) => { const l = g[g.length - 1]; if (l && y === l[1] + 1) l[1] = y; else g.push([y, y]); return g; }, [])
  .map(([a, b]) => (a === b ? `${a}년` : `${a}~${b}년`)).join(', ');
const kidOf = (c) => c.curAge < 19;
const forKid = (c, t) => (kidOf(c) ? t.replace(/·(투자|동업)/g, '') : t); // 어린이·청소년에게는 투자·동업을 권하지 않는다
// 두 십성이 같으면 한 번만 적는다
const twoGods = (a, b) => { const x = godEasy(a), y = godEasy(b); return x === y ? `<b>${x}</b>` : `<b>${x}</b>${jo(x, '과', '와')} <b>${y}</b>`; };
// 십이운성 — 그 자리에서 '나'의 기세만 말한다(직장·가정의 좋고 나쁨이 아님)
const STAGE_ME = { 강: '힘이 실려 있는 편입니다', 중: '힘이 보통입니다', 약: '힘을 앞세우기보다 차분한 편입니다' };

// 명식 글자별 풀이 — 자리(궁위) × 십성 × 십이운성
export function pillarReadings(c) {
  const male = c.gender === 'male', kid = kidOf(c);
  return ['hour', 'day', 'month', 'year'].map(k => { // 화면 순서: 시-일-월-연
    const p = c.pillarInfo[k], g = GUNG[k];
    const life = kid ? g.life.replace(/와 배우자, 가정/, '와 가정') : g.life;
    const base = { key: k, gung: g.name, label: kid && k === 'day' ? '나의 자리' : g.label, life };
    if (k === 'hour' && c.input && c.input.hourUnknown)
      return { ...base, unknown: true, lines: ['태어난 시간을 몰라 비워 두었습니다. 시간을 알게 되면 다시 입력해 보세요.'] };
    const lines = [];
    const me = `이 자리에서 나는 ${STAGE_ME[p.stageLevel]}. (십이운성 ‘${p.stage}’)`;
    if (k === 'day') {
      lines.push(`윗글자 <b>${p.stem}(${p.stemKo})</b>${jo(p.stemKo, '이', '가')} 바로 ‘나 자신’입니다.`);
      lines.push(kid
        ? `아랫글자 <b>${p.branch}(${p.branchKo})</b>의 기운은 <b>${godEasy(p.branchGod)}</b>입니다. ${me}`
        : `아랫글자 <b>${p.branch}(${p.branchKo})</b>${jo(p.branchKo, '은', '는')} 배우자와 가정의 자리이고, 기운은 <b>${godEasy(p.branchGod)}</b>입니다. ${TENGOD_INFO[p.branchGod]?.key || ''} 사람과 인연이 깊다고 봅니다. ${me}`);
    } else {
      const fam = familyOf(p.stemGod, male, kid);
      lines.push(`윗글자 <b>${p.stem}(${p.stemKo})</b>의 기운은 <b>${godEasy(p.stemGod)}</b>입니다. ${TENGOD_INFO[p.stemGod]?.personality || ''}${fam ? ` 가족으로는 ${fam}${jo(fam, '을', '를')} 뜻합니다.` : ''}`);
      lines.push(`아랫글자 <b>${p.branch}(${p.branchKo})</b>의 기운은 <b>${godEasy(p.branchGod)}</b>입니다. ${me}`);
    }
    return { ...base, stem: p.stem, branch: p.branch, lines };
  });
}

// 운에서 들어오는 기운의 주제 — 그 운을 지날 때의 나이로 문장을 고른다
export function godTheme(god, o) { return themeText(TENGOD_GROUP[god], o); }

const grade = (s) => s >= 78 ? { label: '매우 좋음', cls: 'g5' } : s >= 64 ? { label: '좋음', cls: 'g4' } : s >= 48 ? { label: '보통', cls: 'g3' } : s >= 36 ? { label: '조심', cls: 'g2' } : { label: '약함', cls: 'g1' };
const clamp = (s) => Math.max(8, Math.min(96, Math.round(s)));

const gz = (s, b) => `${s}${b}(${STEM_KO[s]}${BRANCH_KO[b]})`;

// ───────────────────────── 종합 풀이(전문 용어판, 접어 둔 칸) ─────────────────────────
const H = e => `${e}(${ELEM_HANJA[e]})`;
const SEASON = b => ('寅卯'.includes(b) ? '아직 찬 기운이 남은 초봄' : '巳午未'.includes(b) ? '더운 계절' : '申酉'.includes(b) ? '서늘한 가을' : '추운 계절');
const unstable = (c, k) => !!(c.hourSensitivity && c.hourSensitivity[k] && !c.hourSensitivity[k].stable);
// 용신과 희신이 서로 누르는 사이인가(희신 자리에 계절 보완 오행이 들어온 경우)
const clash = ys => KE[ys.primary] === ys.helper || KE[ys.helper] === ys.primary;
// 가장 많은 오행 — 동률이면 모두
export function topElements(c) {
  const ec = c.elementCount || {}, max = Math.max(0, ...Object.values(ec));
  return { max, els: max ? Object.keys(ec).filter(k => ec[k] === max) : [] };
}

export function comprehensiveSummary(c) {
  const lines = [];
  const day = c.pillarInfo.day;
  const st = c.strength, ys = c.yongsin, gg = c.gyeokguk;

  lines.push(`일간은 <b>${day.stem}${ELEM_HANJA[day.stemElem]}(${day.stemKo}${day.stemElem})</b>입니다. 모든 풀이는 이 글자를 ‘나’로 놓고 봅니다.`);
  lines.push(`격국은 <b>${gg.name}</b>입니다. ${GYEOKGUK_INFO[gg.name] || ''}${unstable(c, 'gyeokguk') ? ' 태어난 시간에 따라 달라질 수 있습니다.' : ''}`);

  const officer = godGroupOfElement(c.dayStem, ys.primary) === '관성';
  const strongTxt = {
    극신강: '나를 받쳐 주는 힘이 아주 강하게 쏠려 있습니다. 넘치는 힘을 밖으로 풀어내는 때에 잘 풀립니다.',
    신강: `나를 받쳐 주는 힘이 센 편입니다. 가진 힘을 ${officer ? '책임 있는 일과 결실로' : '일과 활동으로'} 쓰는 방향이 좋습니다.`,
    중화: '받쳐 주는 힘과 빼는 힘이 비슷합니다. 힘의 균형이 맞다는 뜻이고, 다섯 기운이 고르게 있다는 뜻은 아닙니다.',
    신약: '나를 받쳐 주는 힘이 조금 부족한 편입니다. 나를 도와주는 운이 올 때 풀립니다.',
    극신약: '나를 받쳐 주는 힘이 많이 부족합니다. 무리하게 넓히기보다 내실과 건강, 도와주는 사람을 챙기는 편이 유리합니다.',
  };
  lines.push(`신강·신약으로는 <b>${st.level}</b>입니다. ${strongTxt[st.level]}${unstable(c, 'strength') ? ' 태어난 시간에 따라 달라질 수 있습니다.' : ''}`);

  // 가장 많은 오행 vs 용신 — 서로 다른 판정임을 밝힌다
  const top = topElements(c), maxEl = top.els[0];
  let yLine = '';
  if (top.els.length === 1 && top.max >= 3 && maxEl !== ys.primary) {
    const grp = godGroupOfElement(c.dayStem, maxEl), eff = GRP_EFFECT[grp];
    const isSupport = grp === '인성' || grp === '비겁';
    if (eff && !ys.strong && !isSupport) yLine += `사주에는 <b>${H(maxEl)}</b>${jo(maxEl, '이', '가')} ${top.max}개로 가장 많지만, ${maxEl}${jo(maxEl, '은', '는')} ${eff} 쪽이라 더 보태야 할 오행이 아닙니다. `;
    else if (eff && ys.strong && isSupport) yLine += `사주에는 <b>${H(maxEl)}</b>${jo(maxEl, '이', '가')} ${top.max}개로 가장 많고 ${eff} 쪽이라, 힘이 이미 센 편이니 더 보태지 않습니다. `;
  }
  const fight = clash(ys);
  yLine += fight
    ? `균형을 잡아 줄 용신은 <b>${H(ys.primary)}</b>입니다. ${ys.reason}. ${SEASON(c.pillars.month[1])}에 태어나 온도 균형(조후)으로는 <b>${H(ys.helper)}</b>도 필요합니다. 둘은 성질이 반대라 한쪽으로 치우치지 않는 것이 좋습니다.`
    : `균형을 잡아 줄 용신은 <b>${H(ys.primary)}</b>, 이를 거드는 희신은 <b>${H(ys.helper)}</b>입니다. ${ys.reason}.`;
  if (ys.johu && !fight) {
    const season = SEASON(c.pillars.month[1]);
    if (ys.johu === ys.primary || ys.johu === ys.helper) yLine += ` ${season}에 태어나 온도 균형(조후)으로도 ${H(ys.johu)}${jo(ys.johu, '이', '가')} 필요합니다.`;
    else yLine += ` ${season}에 태어나 온도 균형(조후)으로는 <b>${H(ys.johu)}</b>${jo(ys.johu, '이', '가')} 있으면 더 좋습니다.`;
  }
  const present = c.elementCount && c.elementCount[ys.primary] > 0;
  if (!present) yLine += ` 용신이 사주 글자에 직접 드러나 있지 않아, 운에서 들어올 때 힘을 얻습니다.`;
  if (unstable(c, 'yongsin')) yLine += ' 태어난 시간을 몰라, 용신은 시간에 따라 달라질 수 있습니다.';
  lines.push(yLine);

  const topGrp = Object.entries(c.groupCount).sort((a, b) => b[1] - a[1])[0];
  if (topGrp[1] >= 3) lines.push(`십성으로는 ${topGrp[0]}(${GRP_EASY[topGrp[0]]})${jo(topGrp[0], '이', '가')} ${topGrp[1]}개로 가장 두드러집니다.`);

  const zero = Object.entries(c.elementCount).filter(([, v]) => v === 0).map(([k]) => k);
  if (zero.length) lines.push(`사주 글자에 <b>${zero.map(H).join('·')}</b>${jo(zero[zero.length - 1], '은', '는')} 없습니다. 없다고 꼭 채워야 하는 것은 아니고, 필요한 기운은 용신으로 따로 봅니다.`);
  return lines;
}

// ───────────────────────── 나는 어떤 사람(쉬운 글) ─────────────────────────
const NUM_KO = { 8: '여덟', 6: '여섯' };
export function easyProfile(c) {
  const rows = [];
  const se = STEM_EASY[c.dayStem], ys = c.yongsin, varies = '태어난 시간에 따라 달라질 수 있습니다.';
  rows.push({ k: '한마디로', t: `<b>${se[0]}</b> 같은 사람입니다. ${se[1]} ${se[2]}` });
  rows.push({ k: '힘의 세기', t: STRENGTH_EASY[c.strength.level], term: c.strength.level, note: unstable(c, 'strength') ? varies : '' });
  const gk = c.gyeokguk.name;
  rows.push({ k: '타고난 방식', t: forKid(c, (GYEOKGUK_INFO[gk] || '').replace(/그릇입니다/g, '사람입니다')), term: gk, note: [kidOf(c) ? '어른이 되었을 때의 모습으로 보세요.' : '', unstable(c, 'gyeokguk') ? varies : ''].filter(Boolean).join(' ') });
  let need = `<b>${ELEM_WORD[ys.primary]}의 기운</b>입니다. 생활에서는 ${ELEM_LIFE[ys.primary]} 같은 것을 가까이하면 좋습니다.`, note = '';
  if (unstable(c, 'yongsin')) {
    const v = c.hourSensitivity.yongsin.values, n = (v.find(x => x.value === ys.primary) || { count: 0 }).count;
    note = `${varies} 열두 시간대를 모두 넣어 보니 ${n ? `12번 중 ${n}번이 같은 결과였습니다.` : '이 결과와 다르게 나왔습니다.'}`;
  }
  rows.push({ k: '필요한 기운', t: need, term: `용신 ${H(ys.primary)}`, note });
  const top = topElements(c), total = Object.values(c.elementCount).reduce((a, b) => a + b, 0);
  const zero = Object.keys(c.elementCount).filter(k => !c.elementCount[k]);
  const names = top.els.map(e => ELEM_WORD[e]);
  const last = names[names.length - 1];
  rows.push({ k: '기운의 분포', t: `${NUM_KO[total] || total} 글자 중 <b>${names.join('·')}</b>의 기운이 ${top.max}개${names.length > 1 ? '씩으로' : '로'} 가장 많${zero.length ? `고, ${iga(zero.map(e => ELEM_WORD[e]).join('·'))} 없습` : '습'}니다. 많다고 좋은 것도, 없다고 나쁜 것도 아닙니다.` });
  return rows;
}

// ───────────────────────── 판단 기록 → 문장 ─────────────────────────
// 문장은 판단 기록(judgments.mjs)을 설명만 한다. 결론 → 근거 → 반대 근거 → 성립 조건 → 유보 순.
const STAT_CLS = { 성립: 'ok', 조건부: 'cond', 보류: 'hold', 불성립: 'no' };
const isHourHold = h => h.startsWith('시각 미상'); // 항목마다 되풀이하지 않고 카드에 한 번만 적는다
export function fmtJudgment(j) {
  const meta = [], hold = j.hold.filter(h => !isHourHold(h));
  if (j.evidence.length) meta.push(`<span class="jm-k">근거</span> ${j.evidence.join(' · ')}`);
  if (j.counter.length) meta.push(`<span class="jm-k">반대 근거</span> ${j.counter.join(' · ')}`);
  if (j.conditions.length) meta.push(`<span class="jm-k">조건</span> ${j.conditions.join(' · ')}`);
  if (hold.length) meta.push(`<span class="jm-k">한계</span> ${hold.join(' · ')}`);
  const claim = j.status === '불성립' ? `이 구조는 해당하지 않습니다 — ${j.claim}` : j.claim;
  return `<span class="jstat jstat-${STAT_CLS[j.status]}">${j.status}</span> <b>${claim}</b>${meta.length ? `<div class="jmeta">${meta.map(m => `<div>${m}</div>`).join('')}</div>` : ''}`;
}
function judged(c) {
  if (!c._judgments) c._judgments = buildJudgments(c);
  return c._judgments;
}

// 카드 공통 모양 — items: 기본 화면의 쉬운 문장 / lines: 접어 둔 근거
const TITLES = {
  wealth: { adult: ['돈', '재물운'], kid: ['용돈과 경제 습관', ''], senior: ['돈과 재산', '재물운'] },
  career: { adult: ['일', '직업운'], kid: ['적성과 공부', ''], senior: ['일과 역할', '직업운'] },
  love: { adult: ['사랑', '연애·결혼운'], kid: ['친구 관계', ''], senior: ['부부와 인연', '연애·결혼운'] },
  health: { adult: ['건강', '건강운'], kid: ['건강', ''], senior: ['건강', '건강운'] },
};
function luckCard(c, key, js, s) {
  const band = bandOf(c.curAge), [title, sub] = TITLES[key][band];
  const items = js.map(j => plainOf(j, band)).filter(Boolean);
  return { key, title, sub, band, score: s, grade: grade(s), showScore: true, items, lines: js.map(fmtJudgment), judgments: js, note: '' };
}

// ───────────────────────── 재물운 ─────────────────────────
export function wealthLuck(c) {
  const js = judged(c).wealth;
  const r = luckCard(c, 'wealth', js, clamp(scoreOf(js, 50)));
  if (r.band === 'kid') {
    r.showScore = false; r.lines = [];
    r.note = '재물운 점수는 어른이 된 뒤를 보는 값이라 적지 않았습니다.';
    if (!r.items.length) r.items.push({ label: '', cls: '', text: '이 사주에서 용돈이나 경제 습관을 두고 따로 짚을 점은 없습니다.', notes: [] });
  }
  return r;
}

// ───────────────────────── 직업운 ─────────────────────────
export function careerLuck(c) {
  const js = judged(c).career.slice();
  const gg = c.gyeokguk;
  const g0 = js.find(j => j.id === 'gyeok');
  if (g0 && GYEOKGUK_INFO[gg.name]) g0.claim = `타고난 그릇(격국)은 ${gg.name} — ${GYEOKGUK_INFO[gg.name]}`;
  // 참고: 개수 최다 십성 — 세력 판단이 아니라 단순 개수라 점수에 넣지 않음
  const topGod = Object.entries(c.godCount).sort((a, b) => b[1] - a[1])[0];
  const hasTop = topGod && topGod[1] >= 1;
  if (hasTop) js.push({
    id: 'top_god', claim: `잘 맞는 분야(참고): ${godEasy(topGod[0])}의 기운 → 「${TENGOD_INFO[topGod[0]].job}」`, delta: 0, status: '보류',
    evidence: [`${topGod[0]} ${topGod[1]}개 (천간·지지 본기 개수 최다)`], counter: [], conditions: [], hold: ['개수 기준이라 위 세력 판단과 다를 수 있음 — 세력 기준 항목을 우선', ...(c.input && c.input.hourUnknown ? ['시각 미상: 시주를 뺀 3주 기준'] : [])],
  });
  const r = luckCard(c, 'career', js, clamp(scoreOf(js, 52)));
  if (!r.items.length) r.items.push({ label: '', cls: '', text: '한쪽으로 뚜렷하게 기우는 분야는 없습니다.', notes: [] });
  if (hasTop) r.items.push({ id: 'top_god', label: '참고', cls: 'hold', text: `${forKid(c, TENGOD_INFO[topGod[0]].job)}도 살펴볼 만합니다.`, why: '사주에 가장 많은 글자로만 본 것이라 위 내용보다 가볍게 보세요.', notes: [], term: topGod[0] });
  if (r.band === 'senior') r.note = '타고난 일하는 방식으로 보시면 됩니다.';
  if (r.band === 'kid') r.note = '어른이 되었을 때의 적성으로 보세요.';
  return r;
}

// ───────────────────────── 연애·결혼운 ─────────────────────────
export function loveLuck(c) {
  const js = judged(c).love.slice();
  const p = js.find(j => j.id === 'spouse_palace');
  const dayBranchGod = c.pillarInfo.day.branchGod, key = TENGOD_INFO[dayBranchGod]?.key || '';
  if (p) p.claim = `배우자 자리(일지)는 ${BRANCH_KO[c.pillarInfo.day.branch]}(${c.pillarInfo.day.branch}), 그 기운은 ${godEasy(dayBranchGod)} — 「${key}」 사람과 인연`;
  const r = luckCard(c, 'love', js, clamp(scoreOf(js, 50)));
  if (r.band === 'kid') {
    const rel = dayMasterDescriptions[c.dayStem]?.relationship;
    r.items = [];
    if (rel) r.items.push({ label: '', cls: '', text: rel, notes: [], term: '일간' });
    const d = js.find(j => j.id === 'dohwa'); if (d) r.items.push(plainOf(d, 'kid'));
    r.showScore = false; r.lines = [];
    r.note = '연애와 결혼은 어른이 된 뒤에 보는 항목이라 적지 않았습니다.';
    return r;
  }
  r.items.splice(Math.min(1, r.items.length), 0, { id: 'spouse_palace', label: '참고', cls: 'hold', text: `배우자로는 ${key} 사람과 인연이 깊다고 봅니다.`, why: '태어난 날의 아랫글자가 배우자 자리이기 때문입니다.', notes: [], term: '일지' });
  return r;
}

// ───────────────────────── 건강운 ─────────────────────────
export function healthLuck(c) {
  const dist = c.elementDist, items = [], ev = [], kid = kidOf(c);
  let s = 60;
  const entries = Object.entries(dist).sort((a, b) => b[1] - a[1]);
  const maxE = entries[0], minE = entries[entries.length - 1];
  const total = Object.values(dist).reduce((a, b) => a + b, 0);
  const add = (text, o = {}) => items.push({ label: '', cls: '', text, notes: [], ...o });

  const spread = maxE[1] - minE[1];
  const distTxt = entries.map(([k, v]) => `${k} ${v.toFixed(1)}`).join(' · ');
  if (spread <= 1.6) { s += 10; add('다섯 기운이 한쪽으로 크게 치우치지 않아 기본 체질이 안정된 편입니다.'); }
  else { s -= 8; add('다섯 기운이 한쪽으로 몰려 있어, 많은 쪽과 적은 쪽을 함께 챙기는 것이 좋습니다.', { why: '힘이 센지 약한지와는 다른 기준입니다. 건강은 다섯 기운이 얼마나 고르게 퍼졌는지로 봅니다.' }); }
  ev.push(`<b>오행 분포</b><div class="jmeta"><div><span class="jm-k">근거</span> 최대와 최소의 차 ${spread.toFixed(1)} (${distTxt}) — 지장간까지 넣은 가중치라 글자 개수와 다릅니다</div></div>`);

  if (maxE[1] >= total * 0.34) add(`<b>${ELEM_WORD[maxE[0]]}의 기운</b>이 많은 편입니다. ${ELEM_INFO[maxE[0]].excess}${jo(ELEM_INFO[maxE[0]].excess, '을', '를')} 살펴 주세요.`, { organ: true, term: `${H(maxE[0])}: ${ELEM_INFO[maxE[0]].organ}` });
  const zeroElems = Object.entries(c.elementCount).filter(([, v]) => v === 0).map(([k]) => k);
  if (zeroElems.length) zeroElems.forEach(z => add(`<b>${ELEM_WORD[z]}의 기운</b>이 적은 편입니다. ${ELEM_INFO[z].lack.replace(/쉬움$/, '쉽습니다')}. ${ELEM_INFO[z].organ}${jo(ELEM_INFO[z].organ, '을', '를')} 평소에 돌보세요.`, { organ: true, term: H(z) }));
  else add(`<b>${ELEM_WORD[minE[0]]}의 기운</b>이 상대적으로 적습니다. ${ELEM_INFO[minE[0]].organ}${jo(ELEM_INFO[minE[0]].organ, '을', '를')} 챙기면 좋습니다.`, { organ: true, term: H(minE[0]) });

  if (c.sinsal.some(x => x.name === '백호살')) { s -= 4; add(`급하게 움직일 때 다치기 쉬우니 ${kid ? '운동과 놀이는' : '운전과 운동은'} 여유 있게 하세요.`, { why: '추진력이 센 기운이 있기 때문입니다.', term: '백호살' }); }

  s = clamp(s);
  const [title, sub] = TITLES.health[bandOf(c.curAge)];
  return { key: 'health', title, sub, band: bandOf(c.curAge), score: s, grade: grade(s), showScore: true, items, lines: ev, note: '' };
}

// ───────────────────────── 지나온 운 ─────────────────────────
const NUM_TIMES = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
export function pastReading(c) {
  const past = c.daeun.list.filter((d, i) => i < c.daeun.currentIdx);
  const lines = [];
  if (!past.length) return { lines: ['아직 지나온 10년 운이 없습니다. 큰 흐름은 이제부터 시작됩니다.'], items: [] };
  lines.push(`지금까지 10년짜리 큰 흐름을 <b>${NUM_TIMES[past.length] || past.length} 번</b> 지나오셨습니다.`);
  const items = past.map(d => ({
    range: `${d.age}~${d.endAge}세`, ganzhi: gz(d.stem, d.branch), god: `${d.stemGod}·${d.branchGod}`, fortune: d.fortune,
    theme: godTheme(d.stemGod, { gender: c.gender, age: d.age, span: 'decade' }),
  }));
  const best = [...past].sort((a, b) => b.fortune.score - a.fortune.score)[0];
  const worst = [...past].sort((a, b) => a.fortune.score - b.fortune.score)[0];
  if (best.fortune.score > 0) lines.push(`<b>${best.age}~${best.endAge}세</b>는 도움이 되는 기운이 들어와 비교적 수월했을 시기입니다.`);
  if (worst.fortune.score < 0) lines.push(`<b>${worst.age}~${worst.endAge}세</b>는 힘이 드는 시기였을 수 있습니다.`);
  return { lines, items };
}

// ───────────────────────── 올해·내년 ─────────────────────────
const daeunAt = (c, ms) => c.daeun.list.find(d => ms >= d.startMs && ms < d.endMs);
// 올해는 지금의 10년 운, 다른 해는 그해 한가운데(7월 1일)의 10년 운으로 본다
const bigOfYear = (c, y) => (y === c.curSajuYear && y === thisYearOf(c) ? c.daeun.list[c.daeun.currentIdx] : daeunAt(c, Date.UTC(y, 6, 1)));
export const thisYearOf = c => c.today.getFullYear(); // 화면의 '올해'는 달력의 해. 사주의 해는 입춘에 바뀌므로 그 전이면 안내를 붙인다
export function yearReading(c, y = thisYearOf(c)) {
  const s = c.seun.find(x => x.year === y) || c.seun[0];
  const isThis = y === thisYearOf(c), word = isThis ? '올해' : '내년';
  const now = y === c.curSajuYear; // 입춘 전의 '올해'는 아직 시작되지 않은 해라 그해 한가운데의 10년 운으로 본다
  const preNote = isThis && !now ? `${y}년의 기운은 입춘(2월 4일 무렵)부터 들어옵니다. 그 전까지는 ${c.curSajuYear}년의 기운이 이어집니다.` : '';
  const big = bigOfYear(c, y);
  const turn = c.daeun.list.find(d => d.startYM.startsWith(`${y}.`));
  const age = isThis ? c.curAge : Math.max(0, y - c.solar.year);
  const lines = [yearMix(big && big.fortune, s.fortune, word)];
  lines.push(`들어오는 기운은 ${twoGods(s.stemGod, s.branchGod)}입니다. ${godTheme(s.stemGod, { gender: c.gender, age, span: 'year' })}`);
  if (turn) lines.push(`${y}년 ${parseInt(turn.startYM.slice(5), 10)}월 무렵에는 10년 운도 ${turn.startMs < c.today ? '바뀌었습니다' : '바뀝니다'}${c.input && c.input.hourUnknown ? '(태어난 시간을 몰라 두 달쯤 차이가 날 수 있습니다)' : ''}.`);
  return { year: y, word, seun: s, big, level: s.fortune.level, levelEasy: LEVEL_EASY[s.fortune.level], animal: BRANCH_ANIMAL[s.branch], ganzhi: gz(s.stem, s.branch), age, lines, preNote };
}

// ───────────────────────── 앞으로 10년 ─────────────────────────
export function futureReading(c) {
  const lines = [];
  const idx = c.daeun.currentIdx;
  const cur = c.daeun.list[idx], next = c.daeun.list[idx + 1];
  const lv = f => `<b>${LEVEL_EASY[f.level]}</b>`;
  if (cur) lines.push(`<b>지금의 10년(${cur.age}~${cur.endAge}세)</b>은 ${lv(cur.fortune)} 단계입니다. ${godTheme(cur.stemGod, { gender: c.gender, age: c.curAge, span: 'decade' })}`);
  if (next) lines.push(`<b>다음 10년(${next.age}~${next.endAge}세)</b>은 ${lv(next.fortune)} 단계입니다. ${next.startYM.replace('.', '년 ').replace(/ 0?(\d+)$/, ' $1월')} 무렵에 바뀝니다. ${godTheme(next.stemGod, { gender: c.gender, age: next.age, span: 'decade' })}`);
  const years = c.seun.filter(s => s.year >= thisYearOf(c));
  // 10년 흐름이 조심스러운 해는 좋아도 '추진하기 좋다'고 하지 않는다
  const up = years.filter(s => s.fortune.score >= 1), held = up.filter(s => lowOf((bigOfYear(c, s.year) || {}).fortune)).map(s => s.year);
  const good = up.map(s => s.year).filter(y => !held.includes(y)), bad = years.filter(s => s.fortune.score <= -1).map(s => s.year);
  if (good.length) lines.push(`<b>${yearSpan(good)}</b>은 도움이 되는 기운이 들어오는 해입니다. 중요한 일을 추진하기 좋습니다.`);
  if (held.length) lines.push(`<b>${yearSpan(held)}</b>은 도움이 들어오지만, 10년 흐름이 조심스러운 때라 신중하게 움직이는 편이 좋습니다.`);
  if (bad.length) lines.push(`<b>${yearSpan(bad)}</b>은 크게 벌이기보다 지키며 가는 편이 좋습니다.`);
  return { current: cur, next, lines, stageNote: cur ? `지금 10년의 십이운성은 ‘${cur.stage}’(${STAGE_INFO[cur.stage]})입니다. 좋고 나쁨이 아니라 내 기세의 단계를 나타냅니다.` : '' };
}

// ───────────────────────── 달마다의 흐름 ─────────────────────────
const kst = ms => { const t = new Date(ms + 9 * 3600000); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() }; };
const mdOf = ms => { const p = kst(ms); return `${p.m}월 ${p.d}일`; };
export const termTime = ms => { const p = kst(ms), z = n => String(n).padStart(2, '0'); return `${p.m}월 ${p.d}일 ${z(p.h)}:${z(p.mi)}`; };
const lowOf = f => !!f && f.score <= -1;
// 문장 번호는 그 달의 글자와 연·월로 정하고 앱을 연 날짜는 쓰지 않는다 — 언제 열어도 같은 달은 같은 풀이가 나온다
// 천간은 10달, 지지는 12달마다 돌아오므로 돌아올 때마다 다른 문장으로 바꾼다. 토는 지지가 넷이라 글자마다 하나씩 준다
function monthSlots(stem, branch, n) {
  const si = STEMS.indexOf(stem), bi = BRANCHES.indexOf(branch), turn = k => Math.floor(k) % 2;
  return [(si % 2) * 2 + turn((n - si) / 10), 4 + (bi % 2) * 2 + (BRANCH_ELEM[branch] === '토' ? +(bi > 6) : turn((n - bi) / 12))];
}
export function monthReading(c) {
  const now = kst(c.today.getTime());
  const items = c.wolun.map(m => {
    const mid = (m.startMs + m.endMs) / 2, big = daeunAt(c, mid), yr = c.seun.find(s => s.year === m.sajuYear);
    const ld = lowOf(big && big.fortune), ly = lowOf(yr && yr.fortune), low = ld && ly ? 'both' : ld ? 'decade' : ly ? 'year' : '';
    const level = m.fortune.level;
    const band = bandOf(Math.max(0, ageAt(c.solar, new Date(mid)))); // 1년 안에 나이대가 바뀌면 문장도 그 달부터 바뀐다
    const gs = [TENGOD_GROUP[m.stemGod], TENGOD_GROUP[m.branchGod]], f = [fortuneOfElement(STEM_ELEM[m.stem], c.yongsin), fortuneOfElement(BRANCH_ELEM[m.branch], c.yongsin)];
    const uniq = gs[0] === gs[1] ? [0] : [0, 1];
    const w = uniq.map(i => monthWord(gs[i], band));
    const year = `${m.month === 1 ? '아직 이어지는 ' : ''}${m.sajuYear}년`;
    const n = m.calYear * 12 + m.month, slot = monthSlots(m.stem, m.branch, n), v = m.calYear % 2;
    const lines = [monthLead(level, { low, high: !low && yr && yr.fortune.score >= 1, mixed: f[0] * f[1] < 0, year, n })];
    const said = p => uniq.filter(i => p(f[i])).map(i => monthTheme(gs[i], f[i], band, slot[i])).join(' ');
    [['좋은 점', x => x > 0], ['', x => x === 0], ['조심할 점', x => x < 0]].forEach(([k, p]) => { const t = said(p); if (t) lines.push(k ? `<b>${k}</b> ${t}` : t); });
    // 부딪히는 자리를 먼저, 어울리는 자리는 끝에 적는다
    // 이음말은 바로 앞 문장이 걱정하는 말이었는지로 고른다
    let neg = lines[lines.length - 1].startsWith('<b>조심할 점');
    m.meets.filter(k => k !== '일지합').forEach((k, i) => { lines.push((i ? '그리고 ' : neg ? '또 ' : lines[0].includes('다만') ? '한편 ' : '다만 ') + monthMeet(k, band, (v + i) % 2)); neg = true; });
    if (m.meets.includes('일지합')) lines.push((neg ? '그래도 ' : '') + monthMeet('일지합', band, v));
    return { ...m, low, level, band, lines, word: w.length > 1 ? `${wa(w[0])} ${w[1]}` : w[0], span: `${mdOf(m.startMs)} ~ ${mdOf(m.endMs - 86400000)}`, ganzhi: gz(m.stem, m.branch) };
  });
  const cur = items[0], next = items.slice(1);
  const turn = kst(cur.endMs), turnToday = turn.m === now.m && turn.d === now.d; // 오늘 절기가 바뀌지만 아직 그 시각 전
  if (turnToday) cur.span = `${mdOf(cur.startMs)} ~ ${mdOf(cur.endMs)}`;
  // 절기가 바뀌기 전이면 달력의 달과 기운의 달이 다르다
  const preNote = cur.month !== now.m ? `${now.m}월의 기운은 ${turnToday ? `오늘 ${termTime(cur.endMs).split(' ').pop()}` : mdOf(cur.endMs)}부터 들어옵니다. 그 전까지는 ${cur.month}월의 기운이 이어집니다.` : '';
  const good = next.filter(m => m.fortune.score >= 1), free = good.filter(m => !m.low), held = good.filter(m => m.low), bad = next.filter(m => m.fortune.score <= -1);
  const span = l => `<b>${monthSpan(l, thisYearOf(c))}</b>`;
  const lines = [];
  if (free.length) lines.push(`${span(free)}은 도움이 되는 기운이 들어오는 달입니다. 중요한 일은 이때로 잡으면 좋습니다.`);
  if (held.length) lines.push(`${span(held)}은 도움이 들어오지만, 더 큰 흐름이 조심스러운 때라 크게 벌이지는 않는 편이 좋습니다.`);
  if (bad.length) lines.push(`${span(bad)}은 새로 벌이기보다 지키며 가는 편이 좋습니다.`);
  if (!lines.length) lines.push('앞으로 열두 달은 크게 좋거나 조심할 달 없이 고르게 흘러갑니다.');
  return { cur, next, items, preNote, lines };
}
// 이어지는 달은 묶는다: 올해 8~9월, 내년 1월, 3월
function monthSpan(ms, y0) {
  const g = [];
  ms.forEach(m => { const l = g[g.length - 1]; if (l && l.y === m.calYear && m.month === l.b + 1) l.b = m.month; else g.push({ y: m.calYear, a: m.month, b: m.month }); });
  return g.map((r, i) => `${!i || g[i - 1].y !== r.y ? (r.y === y0 ? '올해 ' : '내년 ') : ''}${r.a === r.b ? r.a : `${r.a}~${r.b}`}월`).join(', ');
}

// 타임라인용 한 줄
export function daeunLine(d) { return { range: `${d.age}~${d.endAge}세`, ganzhi: gz(d.stem, d.branch), gods: `${d.stemGod}·${d.branchGod}`, stage: d.stage, fortune: d.fortune }; }
export function seunLine(s) { return { year: s.year, ganzhi: gz(s.stem, s.branch), animal: BRANCH_ANIMAL[s.branch], gods: `${s.stemGod}·${s.branchGod}`, fortune: s.fortune }; }

// ───────────────────────── 오늘 운세 ─────────────────────────
const INTERPLAY = [
  [/^일지충/, kid => `나의 자리와 부딪히는 날입니다. 갑작스러운 변화와 ${kid ? '친구와의 ' : ''}다툼에 주의하세요.`],
  [/^일지합/, () => '나의 자리와 어울리는 날입니다. 사람들과 함께하는 일이 편안합니다.'],
  [/^연지충/, () => '집안을 뜻하는 자리와 부딪히는 날입니다. 집안일이나 일정이 바뀔 수 있으니 여유를 두세요.'],
];
export function todayReading(c) {
  const t = c.todayLuck, band = bandOf(c.curAge);
  const tip = dayTip(t.fortune.level, band);
  const lines = [`${twoGods(t.stemGod, t.branchGod)}의 기운이 들어오는 날입니다. ${godTheme(t.stemGod, { gender: c.gender, age: c.curAge, span: 'day' })}`];
  t.interplay.forEach(x => { const r = INTERPLAY.find(([re]) => re.test(x)); if (r) lines.push(r[1](band === 'kid')); });
  return { tip, lines, levelEasy: LEVEL_EASY[t.fortune.level], ganzhi: gz(t.stem, t.branch), today: t };
}

// ───────────────────────── 첫 화면(한눈에) ─────────────────────────
// 다른 탭에서 이미 나온 결론만 옮긴다. L: { wealth, career, love, health }
const FIRST = { wealth: ['jae_force', 'siksang_saengjae', 'strong_holds_jae', 'jae_role', 'jae_kind', 'daeun_jae', 'daeun_holds_jae'], career: ['gwan_in', 'sik_force', 'gwan_force', 'jae_career', 'no_gwan_jae'], love: ['spouse_force'] };
function tileLine(r) {
  const ids = FIRST[r.key] || [];
  if (r.key === 'health') { const h = r.items.find(i => i.organ) || r.items[0]; return h.text; }
  // 힘이 약한 사주의 돈은 '크게 움직이는 돈' 같은 성향보다 감당할 수 있는지를 먼저 말한다
  const weak = r.key === 'wealth' && (r.judgments || []).some(j => j.id === 'jae_force' && /_weak$/.test(j.v))
    && ['daeun_holds_jae', 'jae_da_sin_yak', 'jae_force'].map(id => r.items.find(i => i.id === id)).find(Boolean);
  const pick = weak || r.items.find(i => ids.includes(i.id) && i.cls === 'ok') || r.items.find(i => ids.includes(i.id)) || r.items[0];
  return pick ? (pick.text.match(/^.*?[.!?](?=\s|$)/) || [pick.text])[0] : ''; // 뒤돌아보기(?<=)는 iOS 16.4 전 사파리에서 앱 전체를 멈추게 한다
}
export function overview(c, L) {
  const se = STEM_EASY[c.dayStem], band = bandOf(c.curAge), ys = c.yongsin;
  const yr = yearReading(c);
  // 10년 흐름이 조심스러우면 좋은 해라도 한 단계 낮춰 권한다
  const Y = YEAR_TODO[(yr.big && yr.big.fortune.score <= -1 && { 대길: '길', 길: '평' }[yr.level]) || yr.level];
  const todo = [Y.todo, `${ELEM_WORD[ys.primary]}의 기운 가까이하기: ${ELEM_LIFE[ys.primary]}`];
  const caution = [];
  if (Y.caution) caution.push(band === 'kid' && Y.kidCaution ? Y.kidCaution : Y.caution);
  [L.wealth, L.love].forEach(r => r.items.forEach(i => { if (i.caution && i.cls === 'ok') caution.push(i.caution); }));
  const h = L.health.items.find(i => i.term === '백호살'); if (h) caution.push('급하게 움직이다 다치는 일');
  const tiles = ['wealth', 'career', 'love', 'health'].map(k => ({ key: k, title: L[k].title, grade: L[k].showScore ? L[k].grade : null, line: tileLine(L[k]) }));
  let hourNote = '';
  if (c.input && c.input.hourUnknown) {
    const names = { strength: '힘의 세기', gyeokguk: '타고난 방식', yongsin: '필요한 기운' };
    const v = Object.keys(names).filter(k => unstable(c, k)).map(k => names[k]);
    hourNote = `태어난 시간을 몰라 여섯 글자로만 봤습니다. 성격은 그대로 보셔도 되지만, ${v.length ? `${eunneun(v.join(', '))} 시간에 따라 달라질 수 있습니다. 점수도 마찬가지입니다.` : '점수는 시간을 알면 달라질 수 있습니다.'}`;
  }
  return { who: { image: se[0], text: se[1] }, year: yr, tiles, todo, caution: [...new Set(caution)].slice(0, 2), hourNote };
}

// ───────────────────────── 글자끼리의 작용(합·충·형) ─────────────────────────
// 자리(궁위)별로 충/변동이 어느 인생 영역에 영향 주는지
const POS4 = ['연주', '월주', '일주', '시주'];
const GUNG_FIELD = { 연주: '집안과 어린 시절', 월주: '직장과 사회활동', 일주: '나 자신과 배우자', 시주: '자식과 노년' };
const GUNG_FIELD_KID = { 연주: '집안과 어린 시절', 월주: '부모와 학교생활', 일주: '나 자신', 시주: '앞날의 꿈' };
const fieldsOf = (r, kid) => (r.positions || []).map(i => (kid ? GUNG_FIELD_KID : GUNG_FIELD)[POS4[i]]).filter(Boolean);
const godsOf = (r) => [...new Set((r.gods || []).filter(g => g && g !== '일간').map(godEasy))];

// 합 — 결론은 하나만 낸다: 나와의 합 / 도움 되는 기운이 묶임 / 부담 되는 기운이 묶임 / 그냥 어울림
function hapText(r, kid) {
  const g = godsOf(r).join(', '), roles = r.roles || [];
  if ((r.gods || []).includes('일간')) return `나와 <b>${g}</b>의 기운이 서로 끌어당깁니다. 그쪽에 마음이 쏠리기 쉽습니다.`;
  if (roles.includes('용신') || roles.includes('희신')) return `<b>${g}</b>의 기운이 서로 붙어 있습니다. 나에게 도움이 되는 기운이 묶여 있어, 때가 와야 제 힘을 냅니다.`;
  if (roles.includes('기신')) return `<b>${g}</b>의 기운이 서로 붙어 있습니다. 부담을 주던 기운이 묶여 부담이 줄어듭니다.`;
  return `<b>${g}</b>의 기운이 서로 어울립니다. ${fieldsOf(r, kid).join(', ')} 쪽이 안정됩니다.`;
}
function chungText(r, kid) {
  const g = godsOf(r).join(', '), roles = r.roles || [];
  let s = `${g ? `<b>${g}</b>의 기운이 흔들려 ` : ''}${fieldsOf(r, kid).join(', ')} 쪽에 변화가 생기기 쉽습니다.`;
  if (roles.includes('용신') || roles.includes('희신')) s += ' 나에게 도움이 되는 기운이 부딪히는 것이라 조금 더 신중하면 좋습니다.';
  else if (roles.includes('기신')) s += ' 부담을 주던 기운이 흔들리는 것이라 묵은 문제가 풀리기도 합니다.';
  return s;
}

function relDesc(r, kid) {
  if (r.type === '천간합' || r.type === '육합') return hapText(r, kid);
  if (r.type === '천간충') return `마음이나 생각이 엇갈리는 모양입니다. ${chungText(r, kid)}`;
  if (r.type === '지지충') return `현실에서 두 글자가 부딪히는 모양입니다. ${chungText(r, kid)}`;
  const grp = r.hapGroup ? `<b>${GRP_EASY[r.hapGroup]}</b>의 기운` : `${ELEM_WORD[r.result]}의 기운`;
  if (r.type === '삼합' || r.type === '방합') return `세 글자가 뭉쳐 ${iga(grp.replace(/<\/?b>/g, '')).replace(grp.replace(/<\/?b>/g, ''), grp)} 크게 강해집니다. 인생 전반에 크게 작용합니다.`;
  if (r.type === '반합') return `두 글자가 뭉쳐 ${iga(grp.replace(/<\/?b>/g, '')).replace(grp.replace(/<\/?b>/g, ''), grp)} 어느 정도 힘을 받습니다.`;
  if (r.type === '삼형') return kid ? '세 글자가 서로 긴장하는 모양입니다. 다툼이 생기면 말을 가리는 것이 좋습니다.' : '세 글자가 서로 긴장하는 모양입니다. 말다툼이나 시비를 조심하면 좋고, 법·의료·군경처럼 날카로움을 다루는 일에서는 강점이 됩니다.';
  if (r.type === '상형') return '예의나 관계에서 마찰이 생기기 쉬운 모양입니다.';
  if (r.type === '자형') return '같은 글자가 겹쳐 스스로 고민이 많아지기 쉽습니다.';
  return '';
}

export function relationsReading(c) {
  const rel = c.relations, kid = kidOf(c);
  if (!rel.length) return { lines: ['이 앱이 보는 합·충·형은 없습니다. 글자끼리 당기거나 부딪히는 모양이 적습니다.'], items: [] };
  const n = k => rel.filter(r => r.kind === k).length;
  const hap = n('합'), clashN = n('충') + n('형');
  const parts = [];
  if (hap) parts.push(`잘 어울리는 사이 ${hap}개`);
  if (n('충')) parts.push(`부딪히는 사이 ${n('충')}개`);
  if (n('형')) parts.push(`긴장하는 사이 ${n('형')}개`);
  let head = `${iga(parts.join(', '))} 있습니다. `;
  if (hap >= clashN + 2) head += '어울림이 많아 인연과 협력의 기운이 강한 편입니다.';
  else if (clashN >= hap + 2) head += '부딪힘이 많아 변화가 잦고 활동적인 편입니다.';
  else if (!clashN) head += '사람과 어울리는 힘이 있는 편입니다.';
  else if (!hap) head += '때때로 변화가 생기기 쉬운 편입니다.';
  else head += '어울림과 부딪힘이 섞여 안정과 변화가 번갈아 나타나는 편입니다.';
  return { lines: [head], items: rel.map(r => ({ kind: r.kind, type: r.type, glyphs: r.glyphs, where: r.where, result: r.result, good: r.good, strong: r.strong, desc: relDesc(r, kid) })) };
}

// ───────────────────────── 궁합 ─────────────────────────
export function compatibilityReading(A, B) {
  const cp = compatibility(A, B);
  const g = grade(cp.score);
  const lines = [];

  const minor = A.curAge < 19 || B.curAge < 19, romance = !minor && A.gender !== B.gender;
  let head = `두 분의 궁합은 <b>${cp.score}점 (${g.label})</b>입니다. `;
  if (cp.score >= 78) head += (Math.min(cp.stem.score, cp.branch.score) >= 72 ? '서로의 본바탕과 마음 자리가 잘 어우러지는 좋은 인연입니다. ' : '서로 잘 맞는 점이 많은 좋은 인연입니다. ') + (minor ? '함께 있으면 편안합니다.' : '자연스럽게 끌립니다.');
  else if (cp.score >= 64) head += '무난하고 발전 가능성이 큰 관계입니다. 작은 차이를 맞춰가면 더 깊어집니다.';
  else if (cp.score >= 48) head += '서로 노력으로 맞춰가는 관계입니다. 다름을 인정하면 좋은 사이가 됩니다.';
  else head += '서로 다른 점이 많은 편이라, 이해와 배려의 노력이 많이 필요한 관계입니다.';
  lines.push(head);

  const grpMeaning = g2 => ({ 비겁: '친구나 동료처럼 편한 사이', 식상: '내가 돌보고 챙기게 되는 상대', 재성: '내가 아끼고 이끌고 싶은 상대', 관성: '나를 이끌어 주고 기대게 하는 상대', 인성: '배움과 보살핌을 주는 윗사람 같은 상대' }[TENGOD_GROUP[g2]]);
  // 동성이거나 한쪽이 미성년이면 이성·부부 문장을 쓰지 않는다
  const spouseLine = !romance ? '' : cp.sipseong.spouseMatch ? '한쪽이 이끌고 한쪽이 기대는 사이입니다. 전통 풀이에서는 부부 인연이 깊은 조합으로도 봅니다.' : cp.sipseong.spouseDesc;
  const heart = minor ? HEART_MINOR[cp.branch.rel] : cp.branch.desc;
  const hourMissing = [A, B].map((x, i) => (x.input && x.input.hourUnknown ? ['나', '상대방'][i] : null)).filter(Boolean);

  const sections = [
    { title: '본바탕 궁합', icon: 'fa-user-group', score: cp.stem.score, head: cp.stem.rel, body: (minor && STEM_MINOR[cp.stem.rel]) || cp.stem.desc },
    { title: '마음 자리 궁합', icon: 'fa-heart', score: cp.branch.score, head: cp.branch.rel, body: heart },
    {
      title: '서로 채워주는 기운', icon: 'fa-puzzle-piece', score: cp.complement.score,
      head: cp.complement.count ? `${cp.complement.count}가지 기운을 채워 줌` : cp.complement.bFillsA.length + cp.complement.aFillsB.length ? '없는 기운은 있지만 도움은 작음' : similar(A, B) ? '비슷한 구성' : '채워 주는 기운은 없음',
      body: complementText(cp, similar(A, B), A.yongsin, B.yongsin),
    },
    {
      title: '서로에게 어떤 존재인가', icon: 'fa-arrows-left-right', score: null,
      head: `상대는 나에게 ‘${godEasy(cp.sipseong.aToB)}’, 나는 상대에게 ‘${godEasy(cp.sipseong.bToA)}’`,
      body: `나에게 상대는 <b>‘${grpMeaning(cp.sipseong.aToB)}’</b>입니다.<br>상대에게 나는 <b>‘${grpMeaning(cp.sipseong.bToA)}’</b>입니다.${spouseLine ? '<br>' + spouseLine : ''}`,
    },
  ];

  const note = hourMissing.length ? `${hourMissing.join('와 ')}의 태어난 시간을 몰라 여섯 글자로만 봤습니다. 시간을 알면 점수가 달라질 수 있습니다.` : '';
  return { score: cp.score, grade: g, lines, sections, note, cp };
}

const STEM_MINOR = {
  '천간합 — 깊은 인연': '두 사람의 본바탕이 서로 잘 어우러지는 천간합입니다. 궁합에서 가장 좋게 보는 조합으로, 마음이 잘 통하는 사이입니다.',
  '상대가 나를 누르는 편': '함께 있으면 약간의 긴장이 흐를 수 있습니다. 적당하면 좋은 자극이 되지만, 과하면 눌리는 느낌을 받을 수 있습니다.',
};
const HEART_MINOR = {
  '마음 자리가 딱 맞음': '마음 자리가 서로 잘 맞습니다. 함께 있으면 편안합니다.',
  '마음 자리가 부딪힘': '마음 자리가 서로 부딪힙니다. 서로의 공간을 존중하는 노력이 필요합니다.',
  '생활 코드가 같음': '생활 습관과 취향이 잘 맞습니다.',
  '마음 자리가 잘 통함': '마음 자리가 같은 방향으로 어울립니다. 생각이 잘 통하는 편입니다.',
  '마음 자리가 예민함': '마음 자리가 서로 예민하게 만납니다. 가까울수록 말과 예의를 챙기면 좋습니다.',
  무난함: '특별히 어울리거나 부딪히는 모양은 아닙니다. 무난하고 담담한 관계로 봅니다.',
};
// 다섯 기운의 개수 차이가 작으면 비슷한 구성
const similar = (A, B) => Object.keys(A.elementCount).reduce((n, k) => n + Math.abs(A.elementCount[k] - B.elementCount[k]), 0) < 6;
const words = els => els.map(e => ELEM_WORD[e]).join('·');
function complementText(cp, same, ya, yb) {
  const heavy = (els, ys) => els.filter(e => fortuneOfElement(e, ys) < 0), helps = (els, ys) => els.some(e => fortuneOfElement(e, ys) > 0);
  const ha = heavy(cp.complement.bFillsA, ya), hb = heavy(cp.complement.aFillsB, yb), both = helps(cp.complement.bFillsA, ya) && helps(cp.complement.aFillsB, yb);
  const parts = [];
  if (cp.complement.bFillsA.length) parts.push(`상대에게는 나에게 없는 <b>${words(cp.complement.bFillsA)}</b>의 기운이 있습니다.`);
  if (cp.complement.aFillsB.length) parts.push(`나에게는 상대에게 없는 <b>${words(cp.complement.aFillsB)}</b>의 기운이 있습니다.`);
  if (parts.length) {
    const burden = [ha.length && `<b>${words(ha)}</b>의 기운은 나에게`, hb.length && `<b>${words(hb)}</b>의 기운은 상대에게`].filter(Boolean);
    const tail = !cp.complement.count ? '' : both ? ' 서로 없는 것을 채워 주는 조합입니다.' : ' 한쪽이 다른 쪽을 채워 주는 조합입니다.';
    return parts.join(' ') + tail + (burden.length ? ` 다만 ${burden.join(', ')} 많으면 부담이 되는 쪽이라, 채워 준다고 보지는 않습니다.` : cp.complement.count ? '' : ' 없는 기운이지만 꼭 필요한 쪽은 아니라, 점수에는 넣지 않았습니다.');
  }
  return same ? '두 사람의 기운 구성이 비슷합니다. 채워 주기보다는 공감대와 비슷한 생활 리듬이 강점입니다.' : '서로 없는 기운을 채워 주는 조합은 아닙니다. 다른 점을 알아 두면 도움이 됩니다.';
}
