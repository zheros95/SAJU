// integration.mjs — 통합 화면
// 사주·관상·수상을 하나의 오행으로 합치지 않는다. 각 체계의 결론과 근거를 나란히 놓고,
// 비교 가능한 항목에만 일치·상충·판단 불가를 표시한다.
// 상충을 '겉과 속의 차이'로 풀지 않는다 — 그렇게 하면 어떤 결과도 맞는 해석이 되기 때문.
// 관상의 오행은 얼굴 윤곽 비율로 추정한 오형(五形), 수상의 오행은 이 앱의 대응표(서양 4원소 손유형 → 오행)에서 나온 값이라
// 사주와 같아도 독립된 세 체계의 교차검증이 아니다. 화면에도 그렇게 적는다.
// AI 호출 없음. 규칙 기반.

const HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
const SHENG = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' }; // 상생 (개운 조언에서만 사용)

// 가장 많은 오행 — 동률이면 모두 돌려준다
function dominantElements(c) {
  const ec = c.elementCount || {}, max = Math.max(0, ...Object.values(ec));
  return max ? Object.keys(ec).filter(k => ec[k] === max) : [];
}

// 긴 설명에서 첫 문장만 추출(통합은 요약이 목적)
function firstSent(s) {
  if (!s) return '';
  const t = String(s).trim();
  const seg = (t.match(/^[\s\S]*?[.!?。…](?=\s|$)/) || [t])[0];
  return seg || t;
}

const el = v => (v ? `${v}(${HANJA[v]})` : null);

// 두 오행 값의 비교 판정 — 같으면 일치, 다르면 상충(상생·상극으로 완화하지 않음), 하나라도 없으면 판단 불가
function verdictOf(a, b) {
  if (!a || !b) return '판단 불가';
  return a === b ? '일치' : '상충';
}

// 입력: { saju(차트|null), face(관상|null), palm(수상|null), sajuProfile(일간 설명|null) }
export function readIntegration({ saju, face, palm, sajuProfile }) {
  const els = {};
  const tops = saju ? dominantElements(saju) : [];
  const sajuEl = tops.length === 1 ? tops[0] : null, sajuTop = tops.map(el).join('·');
  let yong = null;
  if (saju) { yong = saju.yongsin?.primary || null; if (sajuEl) els['사주'] = sajuEl; }
  if (face && face.element) els['관상'] = face.element;
  if (palm && palm.element) els['수상'] = palm.element;

  // ── 1) 체계별 결론·근거·한계 ──
  const sources = [];
  if (saju) {
    const ys = saju.yongsin || {}, st = saju.strength || {};
    const hourNote = saju.input?.hourUnknown ? ' 시각 미상이라 시주를 뺀 3주 기준.' : '';
    const hs = saju.hourSensitivity;
    const varies = hs ? Object.entries(hs).filter(([, v]) => !v.stable).map(([k]) => ({ strength: '신강약', yongsin: '용신', gyeokguk: '격국' }[k])) : [];
    sources.push({
      name: '사주',
      conclusion: `일간 ${saju.dayStem} · 가장 많은 오행 ${sajuTop}${tops.length > 1 ? '(같은 개수)' : ''} · 용신 ${el(yong)}${ys.helper ? ` · 희신 ${el(ys.helper)}` : ''}`,
      basis: `${st.level || ''}(비겁+인성 비율 ${st.ratio != null ? Math.round(st.ratio * 100) + '%' : '-'}) → ${ys.method || '억부'} 처방. ${ys.reason ? firstSent(ys.reason) : ''}`,
      limits: `오행 개수·비율 중심의 간이 판단이며 합화 성립은 반영하지 않음.${hourNote}${varies.length ? ` 시각에 따라 바뀌는 결론: ${varies.join('·')}.` : ''}`,
    });
  }
  if (face) {
    sources.push({
      name: '관상',
      conclusion: face.topType ? `얼굴형 ${face.topType} → ${el(face.element)}` : '유형 미판정',
      basis: `얼굴 메시 478점의 윤곽 비율로 오형(五形) 추정${face.shape && face.shape.byUser ? '(얼굴형은 직접 선택)' : ''} · 풀이 항목 ${(face.items || []).length}개`,
      limits: '기준값은 정면 사진 60장의 작은 표본에서 얻은 것. 각도·표정에 따라 유형이 바뀔 수 있고, 현대 얼굴형과 고전 오형의 대응은 고전 근거가 약함. 형태 측정이 성격·능력 판단의 타당성을 뜻하지 않음.',
    });
  }
  if (palm) {
    const answered = Object.keys(palm.answers || {}).filter(k => !['side', 'dominant', 'handType'].includes(k) && palm.answers[k] !== 'unknown').length;
    sources.push({
      name: '수상',
      conclusion: palm.topType ? `${palm.topType} → 앱 대응표로 ${el(palm.element)}` : '손 유형 미판정',
      basis: `손 비율(자동 판별 또는 설문) + 손금 설문 ${answered}개 응답${palm.unread && palm.unread.length ? ` · 판단 보류 ${palm.unread.length}개` : ''}`,
      limits: '손금 자체를 판독하지 않고 사용자 설문에 의존. 서양 4원소 손유형을 오행에 대응시킨 것은 이 앱의 틀이며 전통 공식이 아님.',
    });
  }

  // ── 2) 비교표 — 오행 값이 있는 쌍만, 일치·상충·판단 불가 ──
  const compare = [];
  const pairs = [['관상', '수상'], ['사주', '관상'], ['사주', '수상']];
  const sel = { 사주: !!saju, 관상: !!face, 수상: !!palm };
  const show = k => (k === '사주' && !sajuEl && sajuTop ? `${sajuTop} 같은 개수` : el(els[k]));
  for (const [a, b] of pairs) {
    if (!sel[a] || !sel[b]) continue; // 고르지 않은 체계는 비교하지 않는다
    compare.push({ topic: `${a}과 ${b}`.replace('사주과', '사주와'), a: show(a), b: show(b), verdict: verdictOf(els[a], els[b]) });
  }

  // ── 3) 요약 문장 ──
  const lines = [];
  const n = Object.values(sel).filter(Boolean).length;
  lines.push(`${n === 3 ? '세' : '두'} 가지 풀이를 하나로 합치지 않고 나란히 보여 드립니다. 같은 점이 많다고 더 정확하다는 뜻은 아닙니다.`);
  const agree = compare.filter(c => c.verdict === '일치').length, conflict = compare.filter(c => c.verdict === '상충').length, unknown = compare.filter(c => c.verdict === '판단 불가').length;
  if (compare.length) lines.push(`오행으로 견주면 ${[agree && `같은 것 ${agree}건`, conflict && `다른 것 ${conflict}건`, unknown && `견줄 수 없는 것 ${unknown}건`].filter(Boolean).join(', ')}입니다.`);
  if (agree) lines.push('관상과 수상의 오행은 이 앱이 비율과 대응표로 정한 값이라 <b>독립된 교차검증이 아닙니다</b>. 같은 방향을 가리킨다는 정도로만 보세요.');
  if (conflict) lines.push('서로 다르게 나온 것은 "겉과 속이 다르다"로 풀지 않고 <b>판단을 보류</b>합니다. 그렇게 풀면 어떤 결과도 맞는 말이 되기 때문입니다.');

  // ── 4) 주제별 정리 — 출처를 문장마다 표시, 세 체계를 하나로 묶는 문장은 쓰지 않음 ──
  const charBits = [];
  if (sajuProfile?.basic) charBits.push(`[사주] ${firstSent(sajuProfile.basic)}`);
  if (face?.profile) charBits.push(`[관상] ${face.topType}은 <b>${face.profile.character}</b> 기질로 봅니다(통속 성격론).`);
  if (palm?.profile) charBits.push(`[수상] <b>${palm.profile.character}</b> 기질로 봅니다.`);
  const characterText = charBits.join(' / ');

  const strengths = [];
  if (sajuTop) strengths.push(`[사주] 사주 글자 중에는 ${sajuTop}의 기운이 가장 많습니다. 필요한 기운(용신)과는 다른 이야기입니다.`);
  if (face?.profile) strengths.push(`[관상] ${face.profile.strength}`);
  if (palm?.profile) strengths.push(`[수상] ${palm.profile.strength}`);
  const pa = palm?.answers || {};
  if (pa.sun === 'yes') strengths.push('[수상·설문] 태양선이 있습니다. 전통 풀이에서는 명예와 성취의 표시로 봅니다.');
  const strengthText = strengths.join(' / ');

  const cautions = [];
  if (face?.profile) cautions.push(`[관상] ${face.profile.caution}`);
  if (palm?.profile) cautions.push(`[수상] ${palm.profile.caution}`);
  if (pa.simian === 'yes') cautions.push('[수상·설문] 막쥔손금입니다. 전통 풀이에서는 한곳에 지나치게 몰두할 수 있다고 봅니다.');
  const cautionText = cautions.join(' / ');

  const apts = [];
  if (sajuProfile?.aptitude) apts.push(`[사주] ${firstSent(sajuProfile.aptitude)}`);
  if (face?.profile) apts.push(`[관상] ${face.profile.aptitude}`);
  if (palm?.profile) apts.push(`[수상] ${palm.profile.aptitude}`);
  if (pa.fate === 'clear') apts.push('[수상·설문] 운명선이 뚜렷합니다. 전통 풀이에서는 진로 방향이 분명하다고 봅니다.');
  else if (pa.fate === 'none' || pa.fate === 'weak') apts.push('[수상·설문] 운명선이 약하거나 없습니다. 전통 풀이에서는 스스로 길을 만드는 쪽으로 봅니다.');
  const aptText = apts.join(' / ');

  const rels = [];
  if (sajuProfile?.relationship) rels.push(`[사주] ${firstSent(sajuProfile.relationship)}`);
  if (face?.profile?.relation) rels.push(`[관상] ${face.profile.relation}`);
  if (pa.simian === 'yes') { /* 막쥔손금이면 감정선을 따로 보지 않는다 */ }
  else if (pa.heart === 'curved') rels.push('[수상·설문] 감정선이 길고 휘었습니다. 전통 풀이에서는 정이 많고 표현이 풍부하다고 봅니다.');
  else if (pa.heart === 'straight') rels.push('[수상·설문] 감정선이 곧습니다. 전통 풀이에서는 감정 표현을 절제한다고 봅니다.');
  const relationText = rels.join(' / ');

  const advices = [];
  if (yong) advices.push(`[사주] ${el(yong)}의 기운을 가까이하는 활동이 도움이 된다고 봅니다.`);
  else if (sajuEl) advices.push(`[사주] 가장 많은 ${el(sajuEl)} 기운이 치우치지 않도록 ${el(SHENG[sajuEl])} 활동으로 흘려보내라고 봅니다.`);
  if (sajuProfile?.advice) advices.push(`[사주] ${firstSent(sajuProfile.advice)}`);
  advices.push('모두 과학적으로 검증된 예측이 아닙니다. 나를 돌아보는 재료로만 쓰세요.');
  const adviceText = advices.join(' / ');

  const sections = [
    { title: '성격·기질', icon: 'fa-fingerprint', body: characterText },
    { title: '강점', icon: 'fa-star', body: strengthText },
    { title: '주의할 점', icon: 'fa-triangle-exclamation', body: cautionText },
    { title: '일·적성', icon: 'fa-briefcase', body: aptText },
    { title: '대인·관계', icon: 'fa-people-group', body: relationText },
    { title: '조언', icon: 'fa-lightbulb', body: adviceText },
  ].filter(s => s.body && s.body.trim()).map(s => ({ ...s, items: s.body.split(' / ').map(t => { const m = t.match(/^\[([^\]]+)\]\s*(.*)$/s); return m ? { src: m[1], text: m[2] } : { src: '', text: t }; }) }));

  return { ok: true, lines, els, sources, compare, sections, hasSaju: !!saju, srcNames: [saju && '사주', face && '관상', palm && '수상'].filter(Boolean) };
}
