// glossary.mjs — 사주 전문용어 쉬운 풀이
// ① GLOSSARY: 용어 → 일반인용 한 줄 풀이
// ② annotate(): 본문에서 용어를 찾아 풀이를 끼워 넣음. 쉬운 글(.no-easy)과 근거 줄(.jmeta)에는 붙이지 않는다
// ③ termList(): 카드에 쓰인 용어만 모아 '용어 풀이' 목록으로 만듦

export const GLOSSARY = {
  // ── 십성(十星) ──
  비견: '나와 어깨를 나란히 하는 친구·동료, 독립심의 기운',
  겁재: '내 몫을 놓고 함께 겨루는 라이벌, 승부욕의 기운',
  식신: '좋아하는 일에 몰두해 즐겁게 만들어내는 재능과 먹을 복',
  상관: '틀을 깨고 끼와 말솜씨로 자신을 드러내는 표현력',
  편재: '사업·투자처럼 크게 벌고 크게 쓰는 유동적인 재물',
  정재: '월급처럼 꾸준히 들어오는 안정적인 재물',
  편관: '엄한 상사처럼 나를 강하게 통제하고 단련시키는 힘',
  정관: '법과 규칙처럼 나를 반듯하게 이끄는 질서와 명예',
  편인: '남다른 시각으로 한 분야를 깊이 파고드는 직관적 배움',
  정인: '어머니 품처럼 나를 보살피고 채워주는 배움과 지원',
  비겁: '친구·형제·경쟁자 등 나와 같은 자리에 선 사람들의 기운',
  식상: '재능과 생각을 밖으로 쏟아내는 표현과 활동의 기운',
  재성: '내가 벌고 쓰고 굴리는 돈과 재물 전반의 기운',
  관성: '직장·규칙·책임처럼 나를 다잡고 자리 잡게 하는 힘',
  인성: '공부·문서·보살핌처럼 나를 받쳐주고 채워주는 기운',
  // ── 격국 ──
  식신격: '타고난 재능으로 느긋하게 먹고사는 길을 찾는 창작가형 구조',
  상관격: '톡톡 튀는 끼와 비판 정신이 두드러지는 자유분방한 구조',
  정재격: '월급처럼 꾸준한 재물을 알뜰히 관리하는 성실형 구조',
  편재격: '사업하듯 큰돈을 굴리며 기회를 잡는 활동가형 구조',
  정관격: '규칙과 명예를 중시하는 모범생·공무원 같은 반듯한 구조',
  편관격: '강한 압박을 견디며 카리스마로 돌파하는 승부사형 구조',
  정인격: '배움과 어른의 보살핌을 바탕으로 살아가는 학자형 구조',
  편인격: '남다른 직관과 독특한 분야의 재주가 발달한 구조',
  건록격: '스스로 벌어 제 힘으로 일어서는 자수성가형 구조',
  월겁격: '내 기운과 경쟁자의 기운이 강해 스스로 서되 분배에 신중해야 하는 구조',
  양인격: '칼처럼 날카롭고 강한 기운으로 밀어붙이는 강골형 구조',
  격국: '태어난 달의 기운으로 본 사주의 짜임새',
  십이운성: '기운이 태어나 자라고 스러지는 열두 단계 인생 주기',
  // ── 합·충·형 ──
  천간합: '하늘 글자 둘이 짝을 이뤄 서로 끌어당겨 묶이는 만남',
  천간충: '하늘 글자끼리 정반대 성질로 부딪쳐 서로 흔드는 만남',
  지지충: '땅 글자끼리 정면으로 맞부딪쳐 변화를 일으키는 만남',
  육합: '땅 글자 둘이 짝꿍처럼 붙어 한편이 되는 일대일 결합',
  삼합: '세 땅 글자가 팀을 짜서 하나의 큰 기운을 만드는 결합',
  반합: '세 글자 팀 중 둘만 모여도 약하게 작동하는 절반 결합',
  방합: '같은 계절·같은 동네 출신 세 글자가 뭉치는 결합',
  삼형: '세 글자가 얽혀 서로 신경을 긁는 삼각 마찰 관계',
  상형: '두 글자가 서로 찌르듯 마찰을 주고받는 맞수 관계',
  자형: '같은 글자끼리 만나 스스로 탈이 나는 자기 마찰',
  // ── 신살 ──
  천을귀인: '어려울 때 도와주는 사람이 나타난다는 으뜸가는 행운의 별',
  도화살: '복숭아꽃처럼 사람의 눈길을 끄는 매력과 인기의 기운',
  역마살: '한곳에 머물지 못하고 여기저기 오가게 되는 이동과 변화의 기운',
  화개살: '화려함을 덮고 혼자만의 세계로 향하는 예술·사색의 기운',
  백호살: '호랑이처럼 센 집중력과 추진력을 뜻하는 이름',
  괴강살: '별들의 우두머리라는 뜻으로, 강한 카리스마와 극단적 기복의 기운',
  양인살: '내 힘이 세서 추진력이 강하지만 속도 조절이 필요한 기운',
  신살: '사주 글자의 특정 조합마다 붙여 놓은 행운·주의 표시 같은 별명들',
  // ── 기본 개념 ──
  일간: "태어난 날의 윗글자로, 사주 전체에서 '나 자신'을 뜻하는 기준점",
  천간: '사주 윗줄의 네 글자로, 겉으로 드러나는 하늘의 기운',
  지지: '사주 아랫줄의 네 글자로, 띠 동물로 표현되는 땅의 기운',
  지장간: '아랫줄 글자 속에 숨어 있는 기운들, 겉으로 안 보이는 속사정',
  명식: '생년월일시를 여덟 글자로 펼쳐 놓은 한 사람의 사주 차트',
  용신: '사주의 균형을 잡아 주는 가장 필요한 기운, 나만의 맞춤 처방약',
  희신: '처방약을 거드는 보조 영양제처럼 나를 이롭게 돕는 기운',
  기신: '사주의 균형을 무너뜨려 나에게 부담을 주는 기운',
  구신: '부담 주는 기운 편에 서서 같이 거드는 기운',
  신강: "사주에서 '나'의 힘이 세서 자기 기운이 넘치는 상태",
  신약: "사주에서 '나'의 힘이 약해 주변의 도움이 필요한 상태",
  극신약: "'나'의 힘이 많이 약해 도와주는 기운이 꼭 필요한 상태",
  극신강: "'나'의 힘이 지나치게 넘쳐 한쪽으로 강하게 쏠린 상태",
  중화: '나를 받쳐 주는 힘과 빼는 힘이 비슷한 상태',
  월령: '태어난 달이 쥐고 있는 계절의 힘, 사주에서 가장 센 영향력',
  통근: '겉에 드러난 기운을 아랫글자가 받쳐 주어 힘이 있음',
  투출: '땅속에 숨어 있던 기운이 겉으로 드러나 모습을 보인 것',
  조후: '사주가 춥고 더운지 마르고 습한지 살펴 온도와 습도를 맞추는 일',
  억부: '넘치는 기운은 눌러 주고 모자란 기운은 받쳐 주는 균형 잡기',
  대운: '10년마다 바뀌는 인생의 큰 계절 같은 운의 흐름',
  세운: '해마다 새로 들어오는 그 해 1년치 운의 흐름',
  일진: '하루 단위로 들어오는 그날그날의 운',
  궁위: '사주 여덟 칸이 저마다 맡은 가족·시기 같은 담당 구역',
  배우자궁: '태어난 날 아래 칸으로, 결혼 상대와 부부 관계를 보는 자리',
  태양시: '시계가 아니라 해의 위치로 따진 시각. 이 앱은 서울 기준 평균 32분을 뺍니다',
  // ── 근거 칸에 나오는 복합 용어 ──
  식상생재: '재능을 쓴 것이 돈으로 이어지는 짜임새',
  관인상생: '직장의 기운과 배움의 기운이 서로 이어져 받쳐 주는 짜임새',
  재다신약: '재물의 기운은 많은데 내 힘이 약한 상태',
  비겁쟁재: '비슷한 힘끼리 한 가지 재물을 두고 겨루는 모양',
  재극인: '재물의 기운이 배움의 기운을 누름',
  신강약: "사주에서 '나'의 힘이 센지 약한지",
  십성: '나와 다른 글자의 관계를 열 가지로 나눈 이름',
  오행: '나무·불·흙·쇠·물 다섯 기운',
  투간: '아랫글자 속 기운이 윗글자로 드러난 것',
  본기: '아랫글자가 가진 으뜸 기운',
  월지: '태어난 달의 아랫글자',
  일지: '태어난 날의 아랫글자, 배우자 자리',
  원국: '태어날 때 정해진 사주 글자들',
  합화: '두 글자가 만나 다른 기운으로 바뀌는 것',
  배우자성: '이성이나 배우자를 뜻하는 글자',
};

// ───── 본문 용어 자동 풀이 부착 ─────
let _re = null;
function buildRe() {
  const terms = Object.keys(GLOSSARY)
    .filter(t => t.length >= 2) // 한 글자 용어(병·사·묘 등)는 오인식 위험으로 제외
    .sort((a, b) => b.length - a.length) // 긴 용어 우선(정재격 > 정재)
    .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  _re = terms.length ? new RegExp(['천재성', '십이운성', ...terms].join('|'), 'g') : null; // '천재성'은 용어가 아니라 건너뛰려고 넣는다
}

// 풀이를 붙일 본문 영역만 (표·타임라인·배지 등 좁은 칸은 제외)
const TARGETS = '.prose p, .sinsal-chip p, .pr-block p, .rel-chip p, .mini-note';

export function annotate(root) {
  if (!root) return;
  if (_re === null) buildRe();
  if (!_re) return;
  root.querySelectorAll(TARGETS).forEach(el => {
    if (el.closest('.no-easy')) return;
    const scope = el.closest('.card, .today-card') || root;
    if (!scope.__easySeen) scope.__easySeen = new Set();
    const seen = scope.__easySeen;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (n.parentElement && n.parentElement.closest('.easy, .jmeta')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const text = node.nodeValue;
      _re.lastIndex = 0;
      if (!_re.test(text)) return;
      _re.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0, m;
      while ((m = _re.exec(text))) {
        const term = m[0];
        frag.appendChild(document.createTextNode(text.slice(last, m.index) + term));
        last = m.index + term.length;
        if (GLOSSARY[term] && !seen.has(term)) { // 카드당 같은 용어는 1번만 풀이
          seen.add(term);
          const s = document.createElement('span');
          s.className = 'easy';
          s.textContent = `(${GLOSSARY[term]})`;
          frag.appendChild(s);
        }
      }
      frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  });
}

// 용어 이름 목록 → '용어 풀이' HTML. 근거 문장에 실제로 나온 용어만 싣는다.
export function termList(text, extra = []) {
  if (_re === null) buildRe();
  const plain = String(text).replace(/<[^>]+>/g, ' ');
  const found = [...new Set([...extra, ...(plain.match(_re) || [])])].filter(t => GLOSSARY[t]);
  return found.length ? `<div class="terms"><b>용어 풀이</b><dl>${found.map(t => `<div><dt>${t}</dt><dd>${GLOSSARY[t]}</dd></div>`).join('')}</dl></div>` : '';
}
