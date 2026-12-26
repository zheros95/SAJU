import { buildChart, leapMonthStart } from './saju_engine.mjs?v=17';
import * as T from './saju_text.mjs?v=18';
import { LEVEL_EASY, ELEM_WORD } from './plain.mjs?v=3';
import { dayMasterDescriptions } from './saju_descriptions.mjs?v=11';
import { PALM_QUESTIONS, readPalmistry, detectHandType, palmGuide } from './palmistry.mjs?v=10';
import { FACE_QUESTIONS, FACE_PRIMER, YUNYEON } from './physiognomy_text.mjs?v=1';
import { PALM_PRIMER } from './palmistry_text.mjs?v=1';
import { isMobileDevice, normalizeImage, openCameraModal } from './camera.mjs?v=1';
import { readIntegration } from './integration.mjs?v=7';
import { annotate, termList } from './glossary.mjs?v=5';

// ───────── 오행 색상 ─────────
const ELEM_COLOR = { 목: '#5cc46a', 화: '#f0584b', 토: '#e0a93a', 금: '#e8ebef', 수: '#4aa3f0' };
const ELEM_EN = { 목: 'wood', 화: 'fire', 토: 'earth', 금: 'metal', 수: 'water' };
const S_ELEM = { 甲: '목', 乙: '목', 丙: '화', 丁: '화', 戊: '토', 己: '토', 庚: '금', 辛: '금', 壬: '수', 癸: '수' };
const B_ELEM = { 子: '수', 丑: '토', 寅: '목', 卯: '목', 辰: '토', 巳: '화', 午: '화', 未: '토', 申: '금', 酉: '금', 戌: '토', 亥: '수' };
const colorOf = ch => ELEM_COLOR[S_ELEM[ch] || B_ELEM[ch]] || '#fff';

// ───────── 드롭다운(생년월일·시간) 채우기 ─────────
const byId = (id) => document.getElementById(id);

function setOptions(sel, opts) {
  const prev = sel.value;
  sel.innerHTML = opts.map(o =>
    `<option value="${o.v}"${o.disabled ? ' disabled' : ''}${o.sel ? ' selected' : ''}>${o.t}</option>`).join('');
  if (prev !== '' && opts.some(o => String(o.v) === prev)) sel.value = prev;
}

function hourLabel(h) {
  if (h === 0) return '0시 (자정, 하루의 시작)';
  if (h === 12) return '낮 12시 (정오)';
  if (h < 12) return `오전 ${h}시`;
  return `오후 ${h - 12}시`;
}

function updateDays(sfx) {
  const y = parseInt(byId('birth-year' + sfx).value, 10);
  const m = parseInt(byId('birth-month' + sfx).value, 10);
  const lunar = document.querySelector(`input[name="calendarType${sfx}"]:checked`).value === 'lunar';
  let max = 31;
  if (lunar) max = 30;                              // 음력은 한 달 최대 30일
  else if (y && m) max = new Date(y, m, 0).getDate(); // 양력은 그 달의 실제 일수(윤년 반영)
  const days = [{ v: '', t: '일', disabled: true, sel: true }];
  for (let d = 1; d <= max; d++) days.push({ v: d, t: d + '일' });
  setOptions(byId('birth-day' + sfx), days);
}

// 고른 음력 달이 그해에 두 번 있었을 때만 평달·윤달을 묻는다
function updateLeap(sfx) {
  const y = parseInt(byId('birth-year' + sfx).value, 10), m = parseInt(byId('birth-month' + sfx).value, 10);
  const lunar = document.querySelector(`input[name="calendarType${sfx}"]:checked`).value === 'lunar';
  const start = lunar && y && m ? leapMonthStart(y, m) : null;
  byId('leap-month-wrapper' + sfx).classList.toggle('hidden', !start);
  if (start) byId('leap-note' + sfx).textContent = `${y}년에는 음력 ${m}월이 두 번 있었어요. 나중에 온 ${m}월(윤달)은 양력 ${start.month}월 ${start.day}일에 시작했습니다. 잘 모르겠으면 ‘먼저 온 달’로 두세요.`;
  else document.querySelector(`input[name="isLeap${sfx}"][value="false"]`).checked = true;
}

// 고른 내용을 한 줄로 다시 보여 준다
function updateConfirm(sfx) {
  const v = id => byId(id + sfx).value, pick = n => document.querySelector(`input[name="${n}${sfx}"]:checked`)?.value;
  const el = byId('confirm' + sfx);
  if (!v('birth-month') || !v('birth-day')) { el.textContent = ''; return; }
  const h = v('birth-hour'), mi = v('birth-minute');
  const g = { male: '남성', female: '여성' }[pick('gender')] || '성별을 골라 주세요';
  el.innerHTML = `입력 확인: <b>${pick('calendarType') === 'lunar' ? '음력' : '양력'} ${v('birth-year')}년 ${v('birth-month')}월${pick('isLeap') === 'true' ? '(윤달)' : ''} ${v('birth-day')}일 · ${h === '' ? '시간 모름' : hourLabel(+h).replace(/ \(.*/, '') + (+mi ? ` ${mi}분` : '')} · ${g}</b>`;
}

function updateMinuteState(sfx) {
  byId('birth-minute' + sfx).disabled = byId('birth-hour' + sfx).value === '';
}

function populatePerson(sfx) {
  // 최신 연도가 맨 위, 기본 선택은 1980년(피커가 1980년 근처에서 열리도록)
  const years = [];
  const nowY = new Date().getFullYear();
  for (let y = nowY; y >= 1930; y--) years.push({ v: y, t: y + '년', sel: y === 1980 });
  setOptions(byId('birth-year' + sfx), years);

  const months = [{ v: '', t: '월', disabled: true, sel: true }];
  for (let m = 1; m <= 12; m++) months.push({ v: m, t: m + '월' });
  setOptions(byId('birth-month' + sfx), months);

  const hours = [{ v: '', t: '시간 모름', sel: true }];
  for (let h = 0; h < 24; h++) hours.push({ v: h, t: hourLabel(h) });
  setOptions(byId('birth-hour' + sfx), hours);

  const mins = [];
  for (let m = 0; m < 60; m += 5) mins.push({ v: m, t: m + '분' });
  setOptions(byId('birth-minute' + sfx), mins);

  updateDays(sfx);
  updateMinuteState(sfx);
}

['', '2'].forEach(sfx => {
  populatePerson(sfx);
  byId('person' + (sfx || '1')).addEventListener('change', () => {
    updateDays(sfx); updateMinuteState(sfx); updateLeap(sfx); updateConfirm(sfx);
  });
});

// 혼자/궁합 모드 토글
document.querySelectorAll('input[name="mode"]').forEach(r =>
  r.addEventListener('change', function () {
    const couple = this.value === 'couple';
    byId('person2').classList.toggle('hidden', !couple);
    document.querySelector('#person1 .person-title').classList.toggle('hidden', !couple);
  }));

// ───────── 보기 선택(사주/관상/수상) ─────────
function selectedViews() {
  return [...document.querySelectorAll('input[name="view"]:checked')].map(c => c.value);
}
function syncViewSections() {
  const v = selectedViews();
  byId('saju-section').classList.toggle('hidden', !v.includes('saju'));
  byId('face-block').classList.toggle('hidden', !v.includes('gwansang'));
  byId('palm-block').classList.toggle('hidden', !v.includes('susang'));
  // 사주를 끄면 궁합도 볼 수 없으므로 혼자 보기로 되돌린다
  if (!v.includes('saju')) {
    const solo = document.querySelector('input[name="mode"][value="solo"]');
    if (!solo.checked) { solo.checked = true; solo.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  if (v.includes('susang')) ensurePalmSurvey();
  if (v.includes('gwansang')) ensureFaceSurvey();
}
document.querySelectorAll('input[name="view"]').forEach(c => c.addEventListener('change', syncViewSections));
syncViewSections();

// ── 설문 폼 (사진 아래 자동 생성) ──
const CIRCLED = ['', '①', '②', '③', '④', '⑤', '⑥'];
function questionHtml(q, prefix) {
  return `<div class="form-group palm-q" data-qid="${q.id}">
    <label>${q.n ? `<span class="q-num">${CIRCLED[q.n]}</span> ` : ''}${q.label} ${q.hint ? `<span class="hint">${q.hint}</span>` : ''}</label>
    <div class="radio-col">
      ${q.options.map(o => `<label class="palm-opt"><input type="radio" name="${prefix}-${q.id}" value="${o.value}"> ${o.label}</label>`).join('')}
    </div>
  </div>`;
}
function readAnswers(questions, prefix) {
  const a = {};
  questions.forEach(q => {
    const sel = document.querySelector(`input[name="${prefix}-${q.id}"]:checked`);
    if (sel) a[q.id] = sel.value;
  });
  return a;
}

let _palmSurveyReady = false;
function ensurePalmSurvey() {
  if (_palmSurveyReady) return;
  const basic = PALM_QUESTIONS.filter(q => !q.more), more = PALM_QUESTIONS.filter(q => q.more);
  const html = `<div class="palm-survey">
    <p class="mini-note">손 모양과 손가락 길이는 사진에서 <b>자동으로 잽니다</b>. 손금은 사진이나 실제 손을 보며 골라 주세요. 번호(①~⑥)는 사진 위 안내선의 번호와 같습니다. <b>‘모르겠다’나 빈 항목은 ‘없다’로 보지 않고 판단 보류</b>로 처리합니다.</p>
    <p id="hand-auto-status" class="hand-auto-status hidden" role="status"></p>
    ${basic.map(q => questionHtml(q, 'palm')).join('')}
    <details class="survey-more"><summary>더 자세히 보기 — 보조선·무늬·언덕 (선택, ${more.length}문항)</summary>
      <div class="survey-more-body">${more.map(q => questionHtml(q, 'palm')).join('')}</div>
    </details>
  </div>`;
  byId('palm-block').insertAdjacentHTML('beforeend', html);
  _palmSurveyReady = true;
}
const readPalmAnswers = () => readAnswers(PALM_QUESTIONS, 'palm');

let _faceSurveyReady = false;
function ensureFaceSurvey() {
  if (_faceSurveyReady) return;
  const html = `<div class="palm-survey">
    <p id="face-auto-status" class="hand-auto-status hidden" role="status"></p>
    <details class="survey-more"><summary>사진으로 못 재는 부위 직접 고르기 — 이마·귀·코끝 등 (선택, ${FACE_QUESTIONS.length}문항)</summary>
      <div class="survey-more-body">
        <p class="mini-note">이마 머리선, 귀, 살집은 사진에서 잴 수 없습니다. 고른 항목만 풀이에 더하고, 비워 둔 항목은 풀이하지 않습니다.</p>
        ${FACE_QUESTIONS.map(q => questionHtml(q, 'face')).join('')}
      </div>
    </details>
  </div>`;
  byId('face-block').insertAdjacentHTML('beforeend', html);
  _faceSurveyReady = true;
}
const readFaceAnswers = () => readAnswers(FACE_QUESTIONS, 'face');

// ───────── 사진 입력: 카메라 촬영 / 앨범 선택 (브라우저 내에서만 처리, 서버 전송 없음) ─────────
const uploadedImages = {};
const photoHooks = {}; // key → 사진이 바뀔 때 실행할 함수
async function setPhoto(key, file) {
  if (!file) return;
  const blob = await normalizeImage(file);
  uploadedImages[key] = blob;
  const box = byId(key + '-uploader'), preview = byId(key + '-preview');
  if (preview.dataset.url) URL.revokeObjectURL(preview.dataset.url);
  preview.dataset.url = preview.src = URL.createObjectURL(blob);
  box.querySelector('.up-placeholder').classList.add('hidden');
  box.querySelector('.up-stage').classList.remove('hidden');
  box.querySelector('.up-again').classList.remove('hidden');
  byId(key + '-overlay').classList.add('hidden');
  if (photoHooks[key]) photoHooks[key]();
}
async function takePhoto(key) {
  if (isMobileDevice()) { byId(key + '-cam').click(); return; } // 폰·태블릿: 기본 카메라 앱이 바로 열림
  try {
    const blob = await openCameraModal(key); // PC: 웹캠 창
    if (blob) await setPhoto(key, blob);
  } catch (e) {
    console.error(e);
    alert('카메라를 열지 못했습니다. 브라우저의 카메라 권한을 확인하거나 ‘앨범에서 고르기’로 사진 파일을 선택해 주세요.');
  }
}
['face', 'palm'].forEach(key => {
  ['file', 'cam'].forEach(sfx => byId(`${key}-${sfx}`).addEventListener('change', function () {
    const f = this.files[0];
    this.value = ''; // 같은 사진을 다시 골라도 change가 뜨게
    setPhoto(key, f);
  }));
});
document.querySelectorAll('.up-btn').forEach(btn => btn.addEventListener('click', () => {
  const key = btn.dataset.up;
  if (btn.dataset.act === 'camera') takePhoto(key);
  else byId(key + '-file').click();
}));

// ── 사진 위 안내선 그리기 ──
function waitImage(img) { // img.decode()는 간헐적으로 영원히 안 풀리는 버그가 있어 폴링으로 로드 대기
  return new Promise((resolve, reject) => {
    let n = 0;
    const tick = () => {
      if (img.complete && img.naturalWidth) return resolve();
      if (++n > 80) return reject(new Error('이미지 로드 실패'));
      setTimeout(tick, 100);
    };
    tick();
  });
}
function overlayCtx(key) {
  const img = byId(key + '-preview'), cv = byId(key + '-overlay');
  cv.width = img.naturalWidth; cv.height = img.naturalHeight;
  cv.classList.remove('hidden');
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  return { ctx, W: cv.width, H: cv.height, u: Math.max(cv.width, cv.height) / 500 }; // u: 화면에서 약 1px에 해당하는 굵기 단위
}
function drawFaceOverlay(guide) {
  const o = overlayCtx('face');
  const { ctx, W, H } = o;
  const fx = guide.closed[0].map(p => p[0] * W);
  const u = Math.max(o.u * 0.5, (Math.max(...fx) - Math.min(...fx)) / 220); // 선 굵기는 얼굴 크기에 맞춘다
  const path = (pts, close) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * W, y * H) : ctx.moveTo(x * W, y * H))); if (close) ctx.closePath(); ctx.stroke(); };
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(241,201,68,.9)'; ctx.lineWidth = 1.6 * u;
  guide.closed.forEach(p => path(p, true));
  ctx.strokeStyle = 'rgba(120,200,255,.95)'; ctx.lineWidth = 1.4 * u;
  guide.open.forEach(p => path(p, false));
  // 삼정 가로선
  const xs = guide.closed[0].map(p => p[0]);
  const x0 = Math.min(...xs) * W, x1 = Math.max(...xs) * W;
  ctx.setLineDash([5 * u, 4 * u]); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1 * u;
  guide.levels.forEach(y => { ctx.beginPath(); ctx.moveTo(x0, y * H); ctx.lineTo(x1, y * H); ctx.stroke(); });
  ctx.setLineDash([]);
}
function drawPalmOverlay(guide, lm) {
  const o = overlayCtx('palm');
  const { ctx, W, H } = o;
  // 글자·선 굵기는 사진 크기가 아니라 손 크기에 맞춘다(손이 작게 찍힌 사진에서 글자가 겹치지 않게)
  const palmPx = Math.hypot((lm[9].x - lm[0].x) * W, (lm[9].y - lm[0].y) * H);
  const u = Math.max(o.u * 0.45, Math.min(o.u * 1.6, palmPx / 150));
  const label = (txt, x, y, bg, k = 1) => {
    ctx.font = `600 ${11 * u * k}px sans-serif`;
    const w = ctx.measureText(txt).width + 8 * u * k, h = 15 * u * k;
    ctx.fillStyle = bg; ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); else ctx.rect(x - w / 2, y - h / 2, w, h);
    ctx.fill();
    ctx.fillStyle = '#14151a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 0.5 * u);
  };
  ctx.lineCap = 'round';
  guide.curves.forEach(c => {
    const [a, m, b] = c.pts.map(([x, y]) => [x * W, y * H]);
    ctx.setLineDash([6 * u, 5 * u]);
    ctx.strokeStyle = 'rgba(20,21,26,.55)'; ctx.lineWidth = 4 * u;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(m[0], m[1], b[0], b[1]); ctx.stroke();
    ctx.strokeStyle = 'rgba(241,201,68,.95)'; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(m[0], m[1], b[0], b[1]); ctx.stroke();
    ctx.setLineDash([]);
    // 곡선의 가운데쯤에 번호
    const t = 0.5, mx = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * m[0] + t * t * b[0], my = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * m[1] + t * t * b[1];
    label(CIRCLED[c.n], mx, my, 'rgba(241,201,68,.97)');
  });
  guide.mounts.forEach(mt => label(mt.label, mt.at[0] * W, mt.at[1] * H, 'rgba(160,215,255,.72)', 0.8));
}

// ── 얼굴 사진: 올리는 즉시 메시 인식 → 안내선·촬영 품질 안내 ──
let faceDet = null, faceDetectPromise = null, faceApi = null, faceTok = 0;
function setFaceStatus(html) {
  const el = byId('face-auto-status');
  if (el) { el.innerHTML = html; el.classList.remove('hidden'); }
}
photoHooks.face = () => {
  ensureFaceSurvey();
  faceDet = null;
  const tok = ++faceTok; // 사진을 또 바꾸면 앞 사진의 결과는 버린다
  setFaceStatus('🤖 얼굴 인식 중… (처음에는 모델을 내려받느라 조금 걸립니다)');
  faceDetectPromise = (async () => {
    const img = byId('face-preview');
    try {
      await waitImage(img);
      faceApi = faceApi || await import('./physiognomy.mjs?v=3');
      const det = await Promise.race([
        faceApi.detectFace(img),
        new Promise((_, rej) => setTimeout(() => rej(new Error('face-detect timeout')), 40000)),
      ]);
      if (tok !== faceTok) return;
      if (!det) { setFaceStatus('🙂 사진에서 얼굴을 찾지 못했어요. 정면·밝은 곳에서 다시 찍어 주세요.'); return; }
      faceDet = det;
      drawFaceOverlay(faceApi.faceGuide(det));
      const res = faceApi.readPhysiognomy(det);
      if (!res.ok) { faceDet = null; setFaceStatus('⚠️ ' + res.reason); return; }
      const shape = faceApi.autoShape(det);
      const warn = res.warns.length ? `<br>⚠️ ${res.warns.join('<br>⚠️ ')}` : '';
      setFaceStatus(`🤖 얼굴 인식 완료 — 추정 얼굴형 <b>${shape.weak ? '고른 형(계란형)' : shape.name}</b>. 노란 선이 윤곽, 파란 선이 눈썹·눈·코·입, 점선이 삼정 구분선입니다. 선이 얼굴과 어긋나 있으면 다시 찍어 주세요.${warn}`);
    } catch (e) {
      console.error(e);
      if (tok !== faceTok) return;
      setFaceStatus('얼굴 인식 모듈을 불러오지 못했어요. 인터넷 연결을 확인하고 사진을 다시 올려 주세요.');
    }
  })();
};

// ── 손 사진: 올리는 즉시 관절 인식 → 손모양·좌우 자동 선택, 손금 위치 안내선 ──
const HAND_KO = { earth: '흙손', fire: '불손', air: '공기손', water: '물손' };
function setHandAutoStatus(html) {
  const el = byId('hand-auto-status');
  if (el) { el.innerHTML = html; el.classList.remove('hidden'); }
}
// 자동 인식되는 질문(좌우손·손모양) 표시/숨김
function setAutoQuestionsHidden(hidden) {
  ['side', 'handType'].forEach(qid => {
    document.querySelector(`.palm-q[data-qid="${qid}"]`)?.classList.toggle('hidden', hidden);
  });
}
let handAuto = null;
let handTok = 0;
let handFilled = {}; // 사진 인식이 대신 골라 둔 답 { side, handType }
function fillAuto(qid, v) {
  const r = document.querySelector(`input[name="palm-${qid}"][value="${v}"]`);
  if (r) { r.checked = true; handFilled[qid] = v; }
}
// 새 사진을 올리면 앞 사진이 채운 답만 지운다(직접 고친 답은 그대로)
function clearAuto() {
  Object.entries(handFilled).forEach(([qid, v]) => {
    const r = document.querySelector(`input[name="palm-${qid}"][value="${v}"]`);
    if (r && r.checked) r.checked = false;
  });
  handFilled = {};
}
let handDetectPromise = null; // 제출이 자동판별 완료를 기다리도록 추적 (경쟁상태 방지)
photoHooks.palm = () => {
  ensurePalmSurvey();
  handAuto = null;
  clearAuto();
  setAutoQuestionsHidden(false);
  const tok = ++handTok;
  setHandAutoStatus('🤖 손 인식 중… (처음에는 모델을 내려받느라 조금 걸립니다)');
  handDetectPromise = (async () => {
    const img = byId('palm-preview');
    try {
      await waitImage(img);
      // 모델 로드가 막히면(느린 네트워크·GPU 문제) 수동 선택으로 안내
      const r = await Promise.race([
        detectHandType(img),
        new Promise((_, rej) => setTimeout(() => rej(new Error('hand-detect timeout')), 30000)),
      ]);
      if (tok !== handTok) return;
      if (r && r.type) {
        handAuto = r;
        drawPalmOverlay(palmGuide(r.lm), r.lm);
        fillAuto('handType', r.type);
        fillAuto('side', r.side);
        // 자동 인식된 질문(좌우손·손모양)은 숨기고, 원하면 펼쳐서 고치게
        setAutoQuestionsHidden(true);
        const notes = [];
        if (r.border) notes.push('손 모양이 두 유형의 경계에 가깝습니다. 맞지 않으면 직접 고쳐 주세요.');
        if (!r.reliable) notes.push('손가락이 굽었거나 겹쳐 보여 손가락 길이 풀이는 뺍니다. 손을 활짝 펴고 다시 찍으면 포함됩니다.');
        setHandAutoStatus(`🤖 자동 인식: <b>${r.side === 'right' ? '오른손' : '왼손'}</b> · <b>${HAND_KO[r.type]}</b> <button type="button" class="edit-auto-btn" id="edit-auto-btn">직접 고치기</button><br>사진 위 점선은 손금이 <b>보통 지나는 자리</b>를 관절 위치로 어림한 안내선입니다. 실제 선을 인식한 것이 아니니, 그 근처에서 내 손금을 찾아 아래 문항을 골라 주세요.${notes.length ? '<br>⚠️ ' + notes.join('<br>⚠️ ') : ''}`);
        byId('edit-auto-btn')?.addEventListener('click', () => {
          setAutoQuestionsHidden(false);
          byId('edit-auto-btn').remove();
        });
      } else {
        setAutoQuestionsHidden(false);
        setHandAutoStatus('🖐 손을 또렷이 못 찾았어요. 어느 손인지·손모양을 아래에서 직접 골라 주세요.');
      }
    } catch (e) {
      console.error(e);
      if (tok !== handTok) return;
      setAutoQuestionsHidden(false);
      setHandAutoStatus('손 자동 인식은 건너뛰고, 아래에서 직접 골라 주세요.');
    }
  })();
};

function readPerson(sfx) {
  const year = parseInt(byId('birth-year' + sfx).value, 10);
  const month = parseInt(byId('birth-month' + sfx).value, 10);
  const day = parseInt(byId('birth-day' + sfx).value, 10);
  if (!year || !month || !day) return null;
  if (year < 1900 || year > 2050) return { error: '1900~2050년 출생만 계산할 수 있습니다.' };
  const hv = byId('birth-hour' + sfx).value;
  const hourUnknown = hv === '';
  const hour = hourUnknown ? 12 : parseInt(hv, 10);
  const minute = hourUnknown ? 0 : (parseInt(byId('birth-minute' + sfx).value, 10) || 0);
  const isLunar = document.querySelector(`input[name="calendarType${sfx}"]:checked`).value === 'lunar';
  const isLeap = document.querySelector(`input[name="isLeap${sfx}"]:checked`).value === 'true';
  const gender = document.querySelector(`input[name="gender${sfx}"]:checked`)?.value;
  if (!gender) return { error: '성별을 골라 주세요.' };
  return { year, month, day, hour, minute, isLunar, isLeap, gender, hourUnknown };
}

// 입력 → 명식. 음력은 양력으로 바꾼 뒤에 미래인지 본다.
function chartOf(p) {
  const c = buildChart(p), s = c.solar, n = new Date();
  if (Date.UTC(s.year, s.month - 1, s.day) > Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()))
    throw Object.assign(new Error('아직 오지 않은 날짜입니다. 생년월일을 확인해 주세요.'), { user: true });
  c.input = p;
  return c;
}

// ───────── 제출 ─────────
document.getElementById('saju-form').addEventListener('submit', async function (e) {
  e.preventDefault();
  const views = selectedViews();
  if (!views.length) { alert('무엇을 볼지 하나 이상 선택해 주세요.'); return; }
  const mode = document.querySelector('input[name="mode"]:checked').value;
  // 궁합은 사주만 골랐을 때 볼 수 있다 — 사진을 요구하기 전에 먼저 알린다
  if (mode === 'couple' && views.length > 1) {
    alert('궁합은 [전통사주]만 골랐을 때 볼 수 있어요.\n관상·수상을 끄고 다시 눌러 주세요.');
    return;
  }
  if (views.includes('gwansang') && !uploadedImages.face) { alert('관상을 보려면 얼굴 사진을 올려 주세요.'); return; }
  if (views.includes('susang') && !uploadedImages.palm) { alert('수상을 보려면 손바닥 사진을 올려 주세요.'); return; }

  const btn = e.target.querySelector('.submit-btn');
  const origLabel = btn.innerHTML;
  const setBusy = t => { btn.disabled = true; btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${t}`; };
  const clearBusy = () => { btn.disabled = false; btn.innerHTML = origLabel; };

  try {
    // ── 사주 ──
    let saju = null;
    if (views.includes('saju')) {
      const p1 = readPerson('');
      if (!p1) { alert('태어난 해 · 월 · 일을 모두 선택해 주세요.'); return; }
      if (p1.error) { alert(p1.error); return; }
      if (mode === 'couple') {
        const p2 = readPerson('2');
        if (!p2) { alert('상대방의 태어난 해 · 월 · 일을 모두 선택해 주세요.'); return; }
        if (p2.error) { alert('상대방: ' + p2.error); return; }
        const A = chartOf(p1);
        let B;
        try { B = chartOf(p2); } catch (err) { throw Object.assign(new Error('상대방: ' + err.message), { user: true }); }
        renderCouple(A, B);
        return;
      }
      saju = chartOf(p1);
    }

    // ── 관상 (얼굴 메시 인식은 사진을 올릴 때 이미 시작됨) ──
    let face = null;
    if (views.includes('gwansang')) {
      setBusy('관상 분석 중…');
      if (faceDetectPromise) await faceDetectPromise.catch(() => {});
      if (!faceDet || !faceApi) { clearBusy(); alert(byId('face-auto-status')?.textContent?.trim() || '사진에서 얼굴을 찾지 못했어요. 정면·밝은 곳에서 찍은 얼굴 사진으로 다시 시도해 주세요.'); return; }
      // 유년(나이별 부위)은 세는나이 기준 — 사주를 함께 볼 때만
      const age = saju ? new Date().getFullYear() - saju.solar.year + 1 : null;
      face = faceApi.readPhysiognomy(faceDet, { answers: readFaceAnswers(), age });
      if (!face.ok) { clearBusy(); alert(face.reason); return; }
      face.photo = snapshotWithOverlay('face', faceDet.lm, 0.3);
    }

    // ── 수상 (손 비율은 자동 측정, 손금은 설문) ──
    let palm = null;
    if (views.includes('susang')) {
      // 손 자동 인식이 진행 중이면 끝까지 대기 (내부에 타임아웃이 있어 유한함)
      if (handDetectPromise) {
        setBusy('손 사진 분석 중…');
        await handDetectPromise.catch(() => {});
      }
      const answers = readPalmAnswers();
      if (!handAuto && !Object.values(answers).some(v => v !== 'unknown')) {
        clearBusy();
        alert('사진에서 손을 찾지 못했고 고른 항목도 없어요. 다시 찍거나, 아래 질문에서 하나 이상 골라 주세요.');
        return;
      }
      palm = readPalmistry(answers, handAuto);
      palm.photo = snapshotWithOverlay('palm', handAuto && handAuto.lm, 0.15);
    }

    // ── 통합 교차통변 (2가지 이상 선택 시) ──
    let integration = null;
    if ([saju, face, palm].filter(Boolean).length >= 2) {
      integration = readIntegration({ saju, face, palm, sajuProfile: saju ? dayMasterDescriptions[saju.dayStem] : null });
    }

    clearBusy();
    renderResults({ saju, face, palm, integration });
  } catch (err) {
    if (!err.user) console.error(err);
    clearBusy();
    alert(err.user || /^(\d+년|존재하지 않는)/.test(err.message || '') ? err.message : '분석 중 문제가 발생했습니다: ' + (err.message || err));
  }
});

document.getElementById('reset-btn').addEventListener('click', () => {
  document.getElementById('saju-form').classList.remove('hidden');
  document.getElementById('result-section').classList.add('hidden');
  window.scrollTo(0, 0);
});

// 결과를 PDF 한 파일로 저장
// 폰 폭(420px)으로 맞춘 화면을 A4 비율로 끊어 쪽마다 넣는다. 끊는 위치는 카드 경계 → 문단 경계 순으로 찾는다.
// iOS 홈화면 앱은 download 링크를 무시하므로 공유 시트(파일에 저장)로 넘긴다.
const CAPTURE_W = 420;               // 캡처 폭(CSS px) — 폰 화면 폭
const A4_RATIO = 297 / 210;
const PAGE_MAX_H = Math.floor(CAPTURE_W * A4_RATIO);
const CAPTURE_SCALE = 3;             // 1260px 폭 → A4에서 약 150dpi

function pageBreaks(root) {
  const top0 = root.getBoundingClientRect().top;
  const total = root.scrollHeight;
  // 제목만 쪽 끝에 남거나 타임라인 가운데가 잘리지 않게, 그런 자리는 후보에서 뺀다
  const HEADS = 'h2, h3, summary, .cap-title, .deep-title, .luck-head, .cp-sec-head, .pr-head, .rel-top, .read-head, .it-t, .gauge';
  const stuck = el => {
    if (el.parentElement.closest('.timeline, .eight, .pillars-grid')) return true;
    for (let e = el; e !== root; e = e.parentElement) {
      let prev = e.previousElementSibling;
      while (prev && !prev.offsetHeight) prev = prev.previousElementSibling;
      if (prev) return prev.matches(HEADS);
    }
    return false;
  };
  const tops = sel => [...new Set([...root.querySelectorAll(sel)]
    .filter(el => el.offsetHeight > 0 && !stuck(el))
    .map(el => Math.round(el.getBoundingClientRect().top - top0 - 6)))]
    .filter(y => y > 0 && y < total).sort((x, y) => x - y);
  const major = tops('header, .card, .tab-panel > *, #couple-result > *');               // 카드 경계
  const minor = tops('.card p, .card li, .card tr, .card h3, .card h4, .card .jmeta, .card .timeline, .card .prof > div, .card .mo, .card .pr-block, .card .rel-chip, .card .sinsal-chip, .card > div > div'); // 문단 경계
  const pages = [];
  let start = 0;
  while (start < total - 4) {
    const limit = start + PAGE_MAX_H;
    if (limit >= total) { pages.push([start, total]); break; }
    const pick = (list, min) => list.filter(c => c > start + PAGE_MAX_H * min && c <= limit).pop();
    const end = pick(major, 0.7) || pick(minor, 0.7) || pick(major, 0.4) || pick(minor, 0.4) || limit;
    pages.push([start, end]);
    start = end;
  }
  return pages;
}

const noAnim = doc => {
  const st = doc.createElement('style');
  st.textContent = '*, *::before, *::after { animation: none !important; transition: none !important; }';
  doc.head.appendChild(st);
};

// 페이지 이미지(JPEG dataURL) 목록
async function renderPages(root) {
  const r = root.getBoundingClientRect();
  const pages = pageBreaks(root);
  const chunkMaxH = Math.floor(15e6 / (r.width * CAPTURE_SCALE * CAPTURE_SCALE)); // 캔버스 한도 안에서 묶어 렌더
  const chunks = [];
  pages.forEach(p => {
    const c = chunks[chunks.length - 1];
    if (c && p[1] - c.s <= chunkMaxH) { c.e = p[1]; c.pages.push(p); }
    else chunks.push({ s: p[0], e: p[1], pages: [p] });
  });
  const out = [];
  for (const ch of chunks) {
    const big = await window.html2canvas(root, {
      backgroundColor: '#0b0c10', scale: CAPTURE_SCALE, useCORS: true, onclone: noAnim,
      x: 0, y: ch.s, width: r.width, height: ch.e - ch.s, // x·y는 대상 요소 기준 오프셋
    });
    for (const [s, e] of ch.pages) {
      const sy = Math.round((s - ch.s) * CAPTURE_SCALE);
      const h = Math.min(Math.round((e - s) * CAPTURE_SCALE), big.height - sy);
      const canvas = document.createElement('canvas');
      canvas.width = big.width; canvas.height = h;
      canvas.getContext('2d').drawImage(big, 0, sy, big.width, h, 0, 0, big.width, h);
      out.push({ data: canvas.toDataURL('image/jpeg', 0.88), w: canvas.width, h });
    }
    big.width = big.height = 0;
  }
  return out;
}

function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('스크립트 로드 실패: ' + src));
    document.head.appendChild(s);
  });
}
const ensureHtml2canvas = async () => { if (!window.html2canvas) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'); };
async function ensureJsPDF() {
  if (!window.jspdf) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  return window.jspdf.jsPDF;
}

async function buildPdf(imgs) {
  const JsPDF = await ensureJsPDF();
  const W = 210, H = 297;
  const pdf = new JsPDF({ unit: 'mm', format: 'a4', compress: true });
  imgs.forEach((im, i) => {
    if (i) pdf.addPage();
    pdf.setFillColor(11, 12, 16);
    pdf.rect(0, 0, W, H, 'F');
    const h = Math.min(H, W * im.h / im.w);
    pdf.addImage(im.data, 'JPEG', 0, 0, W, h, undefined, 'FAST');
    pdf.setFontSize(8);
    pdf.setTextColor(150, 150, 150);
    pdf.text(`${i + 1} / ${imgs.length}`, W - 8, H - 6, { align: 'right' });
  });
  return pdf.output('blob');
}

function showPdfSheet(blob, filename, pageCount) {
  const url = URL.createObjectURL(blob);
  const file = new File([blob], filename, { type: 'application/pdf' });
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
  const kb = Math.round(blob.size / 1024);
  const sheet = document.createElement('div');
  sheet.className = 'img-sheet pdf-sheet';
  sheet.innerHTML = `
    <div class="img-sheet-bar">
      <span>PDF를 만들었어요</span>
      <button type="button" class="img-sheet-close" aria-label="닫기"><i class="fas fa-xmark"></i></button>
    </div>
    <div class="pdf-sheet-body">
      <i class="fas fa-file-pdf"></i>
      <div class="pdf-name">${filename}</div>
      <div class="pdf-meta">${pageCount}쪽 · ${kb >= 1024 ? (kb / 1024).toFixed(1) + 'MB' : kb + 'KB'}</div>
      <p class="pdf-hint">${canShare ? '‘저장 / 공유’를 누른 뒤 <b>파일에 저장</b>을 고르면 됩니다. 카카오톡·메일로 바로 보낼 수도 있어요.' : '‘다운로드’를 누르면 다운로드 폴더에 저장됩니다.'}</p>
    </div>
    <div class="img-sheet-btns">
      ${canShare ? '<button type="button" class="submit-btn img-sheet-share"><i class="fas fa-arrow-up-from-bracket"></i> 저장 / 공유</button>' : ''}
      <a class="submit-btn outline-btn img-sheet-dl" href="${url}" download="${filename}" target="_blank" rel="noopener"><i class="fas fa-${canShare ? 'eye' : 'download'}"></i> ${canShare ? '미리보기' : '다운로드'}</a>
    </div>`;
  const close = () => { sheet.remove(); document.body.classList.remove('no-scroll'); setTimeout(() => URL.revokeObjectURL(url), 60000); };
  sheet.querySelector('.img-sheet-close').addEventListener('click', close);
  sheet.addEventListener('click', e => { if (e.target === sheet) close(); });
  const shareBtn = sheet.querySelector('.img-sheet-share');
  if (shareBtn) shareBtn.addEventListener('click', async () => {
    try { await navigator.share({ files: [file], title: filename }); }
    catch (e) { if (e && e.name !== 'AbortError') alert('공유 시트를 열지 못했습니다. 미리보기에서 공유 버튼으로 저장해 주세요.'); }
  });
  document.body.appendChild(sheet);
  document.body.classList.add('no-scroll');
}

async function saveAsPdf(btn, base, prepare) {
  const orig = btn.innerHTML;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> PDF 만드는 중...';
  btn.disabled = true;
  try { await ensureHtml2canvas(); await ensureJsPDF(); } catch (e) {
    console.error(e);
    btn.innerHTML = orig; btn.disabled = false;
    alert('저장 기능을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.');
    return;
  }
  const scrollY = window.scrollY;
  document.body.classList.add('capture-mode'); // 화면을 펼치기 전에 애니메이션부터 끈다
  const restore = prepare();
  void document.querySelector('.glass-container').offsetWidth; // 레이아웃 즉시 반영
  await new Promise(r => setTimeout(r, 30));
  let imgs = null;
  try {
    imgs = await renderPages(document.querySelector('.glass-container'));
  } catch (e) {
    console.error(e);
  } finally {
    document.body.classList.remove('capture-mode');
    restore();
    window.scrollTo(0, scrollY);
  }
  try {
    if (!imgs) throw new Error('캡처 실패');
    const blob = await buildPdf(imgs);
    showPdfSheet(blob, `${base}.pdf`, imgs.length);
  } catch (e) {
    console.error(e);
    alert('PDF 저장에 실패했습니다. 인터넷 연결을 확인해 주세요.');
  } finally {
    btn.innerHTML = orig;
    btn.disabled = false;
  }
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

document.getElementById('save-btn').addEventListener('click', () => {
  saveAsPdf(document.getElementById('save-btn'), `사주풀이_${today()}`, () => {
    // 모든 탭과 접어 둔 칸을 펼쳐서 싣는다
    const panels = [...document.querySelectorAll('.tab-panel')].filter(p => p.classList.contains('hidden') && p.childElementCount);
    const folds = [...document.querySelectorAll('#result-section details')].filter(d => !d.open);
    panels.forEach(p => p.classList.remove('hidden'));
    folds.forEach(d => { d.open = true; });
    return () => {
      folds.forEach(d => { d.open = false; });
      panels.forEach(p => p.classList.add('hidden'));
    };
  });
});

// 궁합 결과 버튼
document.getElementById('couple-reset-btn').addEventListener('click', () => {
  document.getElementById('saju-form').classList.remove('hidden');
  document.getElementById('couple-result').classList.add('hidden');
  window.scrollTo(0, 0);
});

document.getElementById('couple-save-btn').addEventListener('click', () => {
  saveAsPdf(document.getElementById('couple-save-btn'), `궁합_${today()}`, () => () => {});
});
// 용어 풀이 켜고 끄기 — 용어 풀이가 붙은 탭에서만 보인다
const easyBar = document.querySelector('.easy-bar');
easyBar.querySelector('input').addEventListener('change', function () { document.body.classList.toggle('easy-off', !this.checked); });

// 탭 전환
function showTab(tab, { scroll = true, target = null } = {}) {
  document.querySelectorAll('.tab-btn').forEach(b => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on);
    b.tabIndex = on ? 0 : -1;
  });
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('hidden', p.id !== 'tab-' + tab));
  const panel = byId('tab-' + tab);
  easyBar.classList.toggle('hidden', !panel.querySelector('.easy'));
  panel.insertBefore(easyBar, panel.querySelector('.deep-title')?.nextSibling || panel.firstChild);
  // 타임라인은 지금 칸이 가운데 오게 밀어 둔다
  panel.querySelectorAll('.timeline').forEach(tl => {
    const cur = tl.querySelector('.current');
    if (cur) tl.scrollLeft += cur.getBoundingClientRect().left - tl.getBoundingClientRect().left - (tl.clientWidth - cur.offsetWidth) / 2;
  });
  if (scroll) (target && byId(target) || byId('tabs-top')).scrollIntoView({ block: 'start' });
}
const visibleTabs = () => [...document.querySelectorAll('.tab-btn:not(.hidden)')];
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => showTab(btn.dataset.tab));
  btn.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    const list = visibleTabs(), next = list[(list.indexOf(btn) + d + list.length) % list.length];
    showTab(next.dataset.tab, { scroll: false }); next.focus();
  });
});
byId('result-section').addEventListener('click', e => {
  const go = e.target.closest('[data-go]');
  if (go) showTab(go.dataset.go, { target: go.dataset.target });
});

// ───────── 렌더 ─────────
function setTabVisible(tab, on) {
  document.querySelector(`.tab-btn[data-tab="${tab}"]`).classList.toggle('hidden', !on);
}

const TAB_NAME = { chart: '나는 어떤 사람', luck: '돈·일·사랑·건강', time: '올해와 앞으로', gwansang: '관상', susang: '수상', integration: '나란히 보기' };
function renderResults({ saju, face, palm, integration }) {
  document.getElementById('saju-form').classList.add('hidden');
  document.getElementById('couple-result').classList.add('hidden');
  document.getElementById('result-section').classList.remove('hidden');

  // 첫 화면은 사주가 있을 때만 — 안 쓰는 영역은 반드시 비운다(이전 내용이 PDF에 섞이지 않게)
  byId('result-head').classList.toggle('hidden', !saju);
  // 운세 결과는 한 번만 계산해 첫 화면과 탭이 함께 쓴다
  const L = saju && { wealth: T.wealthLuck(saju), career: T.careerLuck(saju), love: T.loveLuck(saju), health: T.healthLuck(saju) };
  byId('result-head').innerHTML = saju ? renderHead(saju) : '';
  byId('overview').innerHTML = saju ? renderOverview(saju, L) : '';
  byId('saju-disc').classList.toggle('hidden', !saju);
  byId('today-banner').innerHTML = saju ? renderToday(saju) : '';

  const html = {
    chart: saju && renderChartTab(saju), luck: saju && renderLuckTab(L), time: saju && renderTimeTab(saju),
    gwansang: face && renderGwansangTab(face), susang: palm && renderSusangTab(palm), integration: integration && renderIntegrationTab(integration),
  };
  const luckBtn = document.querySelector('.tab-btn[data-tab="luck"]');
  const luckName = saju && L.wealth.band === 'kid' ? '적성·친구·건강' : TAB_NAME.luck;
  luckBtn.innerHTML = luckName === TAB_NAME.luck ? '돈·일·<wbr>사랑·건강' : '적성·친구·<wbr>건강';
  const nameOf = t => (t === 'luck' ? luckName : TAB_NAME[t]);
  const on = Object.keys(html).filter(t => html[t]);
  Object.keys(html).forEach(t => {
    setTabVisible(t, !!html[t]);
    const next = on[on.indexOf(t) + 1];
    byId('tab-' + t).innerHTML = html[t] ? `<h2 class="cap-title">${nameOf(t)}</h2>${html[t]}${next ? `<button type="button" class="next-btn" data-go="${next}">다음: ${nameOf(next)} ›</button>` : ''}` : '';
    if (html[t]) annotate(byId('tab-' + t));
  });

  // 사주가 있으면 ‘나는 어떤 사람’부터, 없으면 켜져 있는 첫 탭부터
  showTab(on[0], { scroll: false });
  setTimeout(() => document.querySelectorAll('.gauge-fill,[data-w]').forEach(el => { el.style.width = el.dataset.w; }), 80);
  window.scrollTo(0, 0);
}

// ── 관상·수상 탭 공통 조각 ──
// 사진과 안내선을 한 장으로 합쳐 결과 화면(과 PDF)에 싣는다. 브라우저 안에서만 만든다.
function snapshotWithOverlay(key, pts, margin = 0.3) {
  try {
    const img = byId(key + '-preview'), ov = byId(key + '-overlay');
    const W = img.naturalWidth, H = img.naturalHeight;
    if (!W) return null;
    // 인식된 점들의 둘레에 여백을 붙여 잘라 낸다(점이 없으면 사진 전체)
    let x0 = 0, y0 = 0, x1 = W, y1 = H;
    if (pts && pts.length) {
      const xs = pts.map(q => q.x * W), ys = pts.map(q => q.y * H);
      const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
      x0 = Math.max(0, Math.min(...xs) - bw * margin); x1 = Math.min(W, Math.max(...xs) + bw * margin);
      y0 = Math.max(0, Math.min(...ys) - bh * margin); y1 = Math.min(H, Math.max(...ys) + bh * margin);
    }
    const cw = x1 - x0, ch = y1 - y0;
    const s = Math.min(1, 720 / Math.max(cw, ch));
    const cv = document.createElement('canvas');
    cv.width = Math.round(cw * s); cv.height = Math.round(ch * s);
    const ctx = cv.getContext('2d');
    ctx.drawImage(img, x0, y0, cw, ch, 0, 0, cv.width, cv.height);
    if (!ov.classList.contains('hidden') && ov.width) ctx.drawImage(ov, x0, y0, cw, ch, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.85);
  } catch (e) { console.warn(e); return null; }
}
const gaugeHtml = it => (it.pos == null ? '' : `<div class="fgauge"><span>${it.loWord}</span><div class="ftrack"><i style="left:${(it.pos * 100).toFixed(1)}%"></i></div><span>${it.hiWord}</span></div>`);
const primerHtml = (title, list) => `<div class="card"><h2><i class="fas fa-book-open"></i> ${title}</h2>
  ${list.map(p => `<details class="primer"><summary>${p.title}</summary><p>${p.body}</p></details>`).join('')}</div>`;
const photoHtml = (src, cap) => (src ? `<figure class="read-photo"><img src="${src}" alt=""><figcaption>${cap}</figcaption></figure>` : '');

// ── 관상 탭 렌더 ──
function renderGwansangTab(face) {
  const sh = face.shape;
  const head = `<div class="card">
    <h2><i class="fas fa-eye"></i> 관상 종합</h2>
    ${photoHtml(face.photo, '노란 선은 윤곽, 파란 선은 눈썹·눈·코·입, 점선은 삼정 구분선(눈썹·코밑·턱끝)')}
    <div class="prose">${face.lines.map(l => `<p>${l}</p>`).join('')}</div>
    <div class="badges">
      <span class="badge good"><i class="fas fa-user-tag"></i> ${sh.name}</span>
      <span class="badge"><i class="fas fa-circle-half-stroke"></i> 오형 ${face.topType}</span>
    </div>
    ${face.highlights.length ? `<h3 class="sub">두드러진 특징</h3><ul class="hl-list">${face.highlights.map(h => `<li><b>${h.head}</b> <span>${h.group}</span></li>`).join('')}</ul>` : ''}
    ${face.warns.length ? `<div class="read-warn">${face.warns.map(w => `<p><i class="fas fa-triangle-exclamation"></i> ${w}</p>`).join('')}</div>` : ''}
  </div>`;

  const pctRows = Object.entries(sh.pct).map(([k, v]) => `<div class="element-bar"><span class="label">${k}형</span><div class="bar-fill"><div class="fill ${ELEM_EN[k]}" data-w="${v}%"></div></div><span class="count">${v}%</span></div>`).join('');
  const pf = face.profile;
  const shape = `<div class="card">
    <h2><i class="fas fa-shapes"></i> 얼굴형과 오형 <span class="h2-sub">五形</span></h2>
    <div class="prose">${sh.lines.map(l => `<p>${l}</p>`).join('')}</div>
    <h3 class="sub">윤곽 비율로 본 다섯 형의 가까운 정도</h3>
    <div class="elements-chart">${pctRows}</div>
    <p class="mini-note">얼굴 가로세로비, 하관 폭, 턱끝 폭, 턱 모서리 각으로 계산한 상대 점수입니다. 살집의 두께와 얼굴빛은 반영되지 않습니다.</p>
    <h3 class="sub">${face.topType}의 기질 <span class="h3-sub">통속 성격론</span></h3>
    <table class="kv-table">
      <tr><th>기질</th><td>${pf.character}</td></tr>
      <tr><th>강점</th><td>${pf.strength}</td></tr>
      <tr><th>주의</th><td>${pf.caution}</td></tr>
      <tr><th>맞는 일</th><td>${pf.aptitude}</td></tr>
      <tr><th>관계</th><td>${pf.relation}</td></tr>
    </table>
    <p class="mini-note">고전 상서는 오형을 성격으로 길게 풀지 않고 형이 순수한지만 봤습니다. 이 표는 오행에 인·예·신·의·지를 붙인 데서 나온 요즘의 통속 성격론입니다.</p>
  </div>`;

  const groups = face.groups.map(g => {
    const feats = [...g.feats, ...g.survey].map(f => `<div class="read-item">
        <div class="read-head"><b>${f.head}</b>${f.degree ? `<span class="deg">${f.degree}</span>` : ''}${f.survey ? '<span class="deg alt">직접 선택</span>' : ''}<span class="read-area">${f.label}</span></div>
        ${gaugeHtml(f)}
        <p>${f.text}</p>
      </div>`).join('');
    const normals = g.normals.length ? `<p class="read-normal"><b>평균 범위</b> ${g.normals.map(n => n.label).join(' · ')}</p>` : '';
    const held = g.held.length ? `<p class="read-normal"><b>판정 보류</b> ${g.held.join(' · ')} — 표정의 영향이 커서 뺐습니다.</p>` : '';
    return `<div class="card">
      <h2>${g.title} <span class="h2-sub">${g.hanja}</span>${g.yun ? `<span class="yun-tag">유년 ${g.yun}</span>` : ''}</h2>
      <p class="read-intro">${g.intro}</p>
      ${feats || '<p class="read-none">이 부위에서 평균을 눈에 띄게 벗어난 항목은 없습니다.</p>'}
      ${normals}${held}
    </div>`;
  }).join('');

  const domains = face.domains.length ? `<div class="card">
    <h2><i class="fas fa-layer-group"></i> 분야별로 모아 보기</h2>
    <p class="read-intro">위 풀이를 분야별로 다시 묶었습니다. 같은 분야에 서로 다른 방향의 풀이가 함께 있으면 어느 한쪽으로 합치지 않고 그대로 둡니다.</p>
    ${face.domains.map(d => `<h3 class="sub">${d.title}</h3><ul class="dom-list">${d.items.map(i => `<li><span>${i.src}</span>${i.text}</li>`).join('')}</ul>`).join('')}
  </div>` : '';

  const yun = face.yun ? `<div class="card">
    <h2><i class="fas fa-hourglass-half"></i> 지금 나이의 자리 <span class="h2-sub">流年</span></h2>
    <div class="prose"><p>세는나이 <b>${face.yun.age}세</b>에 옛 상서가 보는 자리는 <b>${face.yun.area}</b>입니다.${face.yun.group ? ` 위의 ‘${face.yun.group}’ 묶음이 지금 시기에 해당합니다.` : ' 이 자리는 사진으로 잴 수 없어 풀이가 없습니다.'}</p></div>
    <details class="primer"><summary>나이별 자리 전체 보기</summary>
      <table class="kv-table">${YUNYEON.map(r => `<tr${face.yun.age >= r[0] && face.yun.age <= r[1] ? ' class="now"' : ''}><th>${r[0] === r[1] ? r[0] : r[0] + '~' + r[1]}세</th><td>${r[2]}</td></tr>`).join('')}</table>
    </details>
    <p class="mini-note">《신상전편》 유년운기부위가의 세는나이 기준입니다. 사주에 입력한 생년으로 계산했습니다.</p>
  </div>` : '';

  const method = `<p class="mini-note">측정 방법: 얼굴 메시 478점의 3D 좌표로 고개 방향을 정면으로 돌려놓은 뒤 부위 간 비율을 잽니다. 기준값은 한국인 정면 사진 60장을 같은 방식으로 재서 얻은 평균과 편차이고, 표본이 작아 정밀한 통계는 아닙니다. 이마 머리선·귀·살집·얼굴빛·눈빛은 잴 수 없습니다.</p>`;
  const disc = `<p class="disclaimer">관상은 검증된 학문이 아닙니다. 현대 연구가 확인한 것은 얼굴이 첫인상을 만든다는 데까지이고, ‘잘 맞는다’는 느낌은 <b>바넘효과·확증편향</b>에서 옵니다. 자기성찰용 참고로만 보고, 외모로 자신이나 타인을 단정하지 마세요.</p>`;
  return head + shape + groups + domains + yun + primerHtml('관상을 읽는 틀', FACE_PRIMER) + method + disc;
}

// ── 수상 탭 렌더 ──
function renderSusangTab(palm) {
  const head = `<div class="card">
    <h2><i class="fas fa-hand"></i> 수상 종합</h2>
    ${photoHtml(palm.photo, '점선과 번호는 손금이 보통 지나는 자리를 어림한 안내선입니다(실제 선을 인식한 것이 아닙니다)')}
    <div class="prose">${palm.lines.map(l => `<p>${l}</p>`).join('')}</div>
    <div class="badges">
      ${palm.side ? `<span class="badge"><i class="fas fa-hand"></i> ${palm.side}</span>` : ''}
      ${palm.topType ? `<span class="badge good"><i class="fas fa-hand-sparkles"></i> ${palm.topType}</span>` : ''}
      ${palm.element ? `<span class="badge"><i class="fas fa-circle-half-stroke"></i> 오행 ${palm.element}</span>` : ''}
    </div>
  </div>`;
  const groups = (palm.groups || []).map(g => `<div class="card">
      <h2>${g.n ? `<span class="q-num">${CIRCLED[g.n]}</span> ` : ''}${g.title} <span class="h2-sub">${g.hanja}</span></h2>
      <p class="read-intro">${g.intro}</p>
      ${g.items.map(it => `<div class="read-item">
        <div class="read-head"><b>${it.cls}</b>${it.auto ? '<span class="deg alt">사진 측정</span>' : ''}<span class="read-area">${it.area}</span></div>
        ${gaugeHtml(it)}
        <p>${it.text}</p>
        ${it.note ? `<p class="read-note">${it.note}</p>` : ''}
      </div>`).join('')}
    </div>`).join('');
  const disc = `<p class="disclaimer">수상은 검증된 학문이 아닙니다. 손바닥의 주요 주름은 태아기에 생기고 평생 거의 변하지 않습니다. ‘잘 맞는다’는 느낌은 <b>바넘효과·확증편향</b>에서 오니 자기성찰용 참고로만 보세요.</p>`;
  return head + groups + primerHtml('손금을 읽는 틀', PALM_PRIMER) + disc;
}

// ── 통합 교차통변 탭 렌더 ──
function renderIntegrationTab(intg) {
  const vName = { 일치: '같음', 상충: '다름', '판단 불가': '견줄 수 없음' }, vCls = { 일치: 'good', 상충: 'warn' };
  const cmp = (intg.compare || []).map(c => `<li><b>${c.topic}</b> <span class="badge ${vCls[c.verdict] || ''}">${vName[c.verdict]}</span><br>${c.a || '오행 없음'} / ${c.b || '오행 없음'}</li>`).join('');
  const head = `<div class="card integration-card no-easy">
    <h2>${(intg.srcNames || []).join('·')} 나란히 보기</h2>
    <div class="prose">${intg.lines.map(l => `<p>${l}</p>`).join('')}</div>
    ${cmp ? `<ul class="cmp-list">${cmp}</ul>` : ''}
  </div>`;
  const secs = (intg.sections || []).map(s => `<div class="card no-easy">
    <h2><i class="fas ${s.icon}"></i> ${s.title}</h2>
    <ul class="dom-list">${s.items.map(i => `<li>${i.src ? `<span>${i.src}</span>` : ''}${i.text}</li>`).join('')}</ul>
  </div>`).join('');
  const src = fold('어떻게 나온 결론인가요?', '체계별 근거와 한계', (intg.sources || []).map(s => `<h3 class="sub">${s.name}</h3><table class="kv-table"><tr><th>결론</th><td>${s.conclusion}</td></tr><tr><th>근거</th><td>${s.basis}</td></tr><tr><th>한계</th><td>${s.limits}</td></tr></table>`).join(''));
  return head + secs + src;
}

const pad = n => String(n).padStart(2, '0');
const hm = t => `${pad(t.hour)}:${pad(t.minute)}`;
// 접어 두는 카드
const fold = (title, sub, body, cls = '') => `<details class="card fold ${cls}"><summary><span>${title}${sub ? ` <small>${sub}</small>` : ''}</span></summary><div class="fold-body">${body}</div></details>`;
const PILLARS = [['hour', '시주', '태어난 시'], ['day', '일주', '태어난 날'], ['month', '월주', '태어난 달'], ['year', '연주', '태어난 해']];
const noHour = (c, k) => k === 'hour' && c.input.hourUnknown;

// ───────── 궁합 렌더 ─────────
function calText(c) {
  const i = c.input, s = c.solar, ymd = o => `${o.year}년 ${o.month}월 ${o.day}일`;
  if (!i.isLunar) return `양력 ${ymd(s)}`;
  const twin = i.isLeap ? '(윤달)' : leapMonthStart(i.year, i.month) ? '(평달)' : '';
  return `음력 ${i.year}년 ${i.month}월${twin} ${i.day}일 = 양력 ${ymd(s)}`;
}
const timeText = c => (c.input.hourUnknown ? '시간 모름' : hm(c.input));

// 여덟 글자 — 오른쪽부터 해·달·날·시(전통 배열)
function eightChars(c, cls = '') {
  return `<div class="eight ${cls}">${PILLARS.map(([k, , pos]) => {
    const p = c.pillarInfo[k], u = noHour(c, k);
    return `<div class="${k === 'day' ? 'me' : ''}"><small>${pos.replace('태어난 ', '')}</small>${u ? '<b class="unk">?</b><small>모름</small>' : `<b><span style="color:${colorOf(p.stem)}">${p.stem}</span><span style="color:${colorOf(p.branch)}">${p.branch}</span></b><small>${p.stemKo}${p.branchKo}</small>`}</div>`;
  }).join('')}</div>`;
}

// 태어난 시각·날짜에 대해 꼭 알려야 할 것
function timeNotes(c) {
  const t = c.time, out = [];
  if (t) {
    if (t.edge === 'gap') out.push(`${hm(c.input)}은 그날 서머타임이 시작되며 시계가 1시간 건너뛴 때라 실제로는 없던 시각입니다. 출생 시각을 다시 확인해 주세요.`);
    if (t.dst) out.push(`태어난 때는 서머타임 기간이라 시계에서 1시간을 빼고 계산했습니다(${hm(c.input)} → ${hm(t.std)}).${t.edge === 'twice' ? ' 이 시각은 서머타임이 끝나며 두 번 있었고, 먼저 온 쪽으로 봤습니다.' : ''}${t.std.day !== c.solar.day ? ` 그래서 태어난 날의 글자는 전날(${t.std.month}월 ${t.std.day}일) 것으로 봤습니다.` : ''}`);
    if (t.midnight) out.push(`밤 11시 반에서 0시 반 무렵에 태어나면 날짜를 어느 쪽으로 볼지 풀이마다 다릅니다. 이 앱은 ${t.dst ? '서머타임을 뺀 ' : ''}시계의 0시에 날짜를 바꿉니다. 다른 기준으로 보면 태어난 날의 글자가 ${t.altDay.join('')}입니다.`);
    const near = Math.min(t.toNext, t.fromPrev);
    if (near <= 10) out.push(`태어난 시각이 ‘시’가 바뀌는 때와 ${near ? `약 ${near}분 차이입니다` : '거의 같습니다'}. 몇 분만 달라도 태어난 시의 글자가 바뀔 수 있습니다.`);
  }
  if (c.termWarning != null) out.push(`태어난 시각이 절기가 바뀌는 때와 약 ${c.termWarning}분 차이입니다. 기록이 몇 분만 달라도 태어난 달(또는 해)의 글자가 바뀔 수 있습니다.`);
  if (c.termDayWarning) out.push('태어난 날이 절기가 바뀌는 날입니다. 시간에 따라 태어난 달(입춘이면 해까지)의 글자가 달라지므로, 시간을 확인한 뒤 다시 보시길 권합니다. 지금은 낮 12시로 계산했습니다.');
  return out;
}
const warnHtml = notes => (notes.length ? `<div class="warn-note">${notes.map(n => `<p>${n}</p>`).join('')}</div>` : '');

function renderCouple(A, B) {
  document.getElementById('saju-form').classList.add('hidden');
  document.getElementById('result-section').classList.add('hidden');
  document.getElementById('couple-result').classList.remove('hidden');
  const r = T.compatibilityReading(A, B);
  const pCard = (c, label) => `<div class="cp-person">
      <div class="cp-plabel">${label} · ${c.input.gender === 'male' ? '남성' : '여성'} · ${c.curAge}세</div>
      ${eightChars(c, 'small')}
      <div class="cp-cal">${calText(c)} · ${timeText(c)}</div></div>`;

  document.getElementById('couple-head').innerHTML = `
    <div class="result-head"><h2 class="head-title">두 사람의 궁합</h2>
      <div class="cp-score"><span class="cp-score-num ${r.grade.cls}">${r.score}<small>점</small></span> <span class="grade ${r.grade.cls}">${r.grade.label}</span></div>
      <div class="gauge"><div class="gauge-fill ${r.grade.cls}" data-w="${r.score}%"></div></div>
    </div>
    <div class="cp-persons">${pCard(A, '나')}${pCard(B, '상대방')}</div>
    ${warnHtml([...(r.note ? [r.note] : []), ...timeNotes(A).map(n => '나: ' + n), ...timeNotes(B).map(n => '상대방: ' + n)])}`;

  const secCards = r.sections.map(s => `
    <div class="card cp-sec">
      <div class="cp-sec-head"><h2><i class="fas ${s.icon}"></i> ${s.title}</h2>${s.score != null ? `<span class="cp-sec-score">${s.score}점</span>` : ''}</div>
      <p class="cp-sec-rel">${s.head}</p>
      <p class="cp-sec-body">${s.body}</p>
    </div>`).join('');
  document.getElementById('couple-body').innerHTML = `
    <div class="card"><div class="prose">${r.lines.map(l => `<p>${l}</p>`).join('')}</div></div>
    ${secCards}`;

  setTimeout(() => document.querySelectorAll('#couple-result [data-w]').forEach(el => { el.style.width = el.dataset.w; }), 80);
  window.scrollTo(0, 0);
}

const GRADE_CLS = { 대길: 'g5', 길: 'g4', 평: 'g3', 주의: 'g2', 흉: 'g1' };
const lvBadge = lv => `<span class="grade ${GRADE_CLS[lv]}">${LEVEL_EASY[lv]}</span>`;

// ───────── 첫 화면 ─────────
function renderHead(c) {
  return `${eightChars(c)}
    <div class="ming-sub">${calText(c)} · ${timeText(c)}<br>${c.input.gender === 'male' ? '남성' : '여성'} · 만 ${c.curAge}세</div>
    ${warnHtml(timeNotes(c))}`;
}

function renderOverview(c, L) {
  const o = T.overview(c, L);
  const list = (cls, title, items) => (items.length ? `<div class="ov-list ${cls}"><b>${title}</b><ul>${items.map(t => `<li>${t}</li>`).join('')}</ul></div>` : '');
  return `<div class="card ov-card">
    <h2>한눈에 보기</h2>
    <p class="ov-who"><small>나는 어떤 사람</small><b>${o.who.image}</b> 같은 사람. ${o.who.text}</p>
    <p class="ov-year"><small>올해 ${o.year.year}년 ${lvBadge(o.year.level)}</small>${o.year.lines[0]}</p>${o.year.preNote ? `<p class="mini-note">${o.year.preNote}</p>` : ''}
    <div class="ov-tiles">${o.tiles.map(t => `<button type="button" class="ov-tile" data-go="luck" data-target="luck-${t.key}">
      <span class="ov-tt">${t.title}${t.grade ? ` <span class="grade ${t.grade.cls}">${t.grade.label}</span>` : ''}</span><span class="ov-tl">${t.line}</span></button>`).join('')}</div>
    ${list('todo', '할 일', o.todo)}${list('caution', '조심할 일', o.caution)}
    ${o.hourNote ? `<p class="mini-note">${o.hourNote}</p>` : ''}
  </div>`;
}

function renderToday(c) {
  const r = T.todayReading(c), t = c.todayLuck;
  return `<details class="card fold today-card"><summary><span>오늘 ${lvBadge(t.fortune.level)}<br><span class="today-tip">${r.tip}</span></span></summary>
    <div class="fold-body today-text">${r.lines.map(l => `<p>${l}</p>`).join('')}<p class="mini-note">오늘(${t.date.m}월 ${t.date.d}일)의 글자는 ${r.ganzhi}입니다.</p></div></details>`;
}

// ── 탭1: 나는 어떤 사람 ──
function renderChartTab(c) {
  return profileCard(c) + dayMasterCard(c) + ohaengCard(c)
    + '<h3 class="deep-title">더 깊이 보기 <small>전문 용어가 나옵니다. 읽지 않으셔도 됩니다.</small></h3>'
    + mingsikTable(c) + pillarCard(c) + relationsCard(c) + sinsalCard(c) + summaryCard(c);
}

function profileCard(c) {
  return `<div class="card no-easy"><h2>나는 어떤 사람</h2>
    <dl class="prof">${T.easyProfile(c).map(r => `<div><dt>${r.k}</dt><dd>${r.t}${r.term ? ` <span class="term">${r.term}</span>` : ''}${r.note ? `<span class="dd-note">${r.note}</span>` : ''}</dd></div>`).join('')}</dl></div>`;
}

function dayMasterCard(c) {
  const dm = dayMasterDescriptions[c.dayStem];
  if (!dm) return '';
  const rows = [['성격', dm.basic], [c.curAge < 19 ? '커서 잘 맞는 일' : '잘 맞는 일', dm.aptitude], ['사람들과', dm.relationship], ['도움말', dm.advice]];
  return `<div class="card no-easy"><h2>타고난 성격 <span class="h2-sub">일간 ${c.dayStem}(${c.pillarInfo.day.stemKo})</span></h2>
    <dl class="prof">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
}

function ohaengCard(c) {
  const total = Object.values(c.elementCount).reduce((a, b) => a + b, 0) || 8;
  const bars = ['목', '화', '토', '금', '수'].map(el => {
    const n = c.elementCount[el];
    return `<div class="element-bar"><span class="label">${ELEM_WORD[el]} <small>${el}</small></span>
      <div class="bar-fill"><div class="fill ${ELEM_EN[el]}" data-w="${(n / total) * 100}%"></div></div>
      <span class="count">${n}개</span></div>`;
  }).join('');
  return `<div class="card no-easy"><h2>다섯 기운의 개수 <span class="h2-sub">오행</span></h2>
    <div class="elements-chart">${bars}</div></div>`;
}

function mingsikTable(c) {
  const cols = PILLARS.map(([k, ko, pos]) => {
    const p = c.pillarInfo[k], isDay = k === 'day';
    if (noHour(c, k)) return `<div class="pcol unk"><div class="pcol-h">${ko}<small>${pos}</small></div><div class="glyph">?</div><div class="meta">모름</div></div>`;
    return `<div class="pcol ${isDay ? 'is-day' : ''}">
      <div class="pcol-h">${ko}<small>${pos}</small></div>
      <div class="god">${isDay ? '나' : p.stemGod}</div>
      <div class="glyph" style="color:${colorOf(p.stem)}">${p.stem}<small>${p.stemKo}</small></div>
      <div class="glyph" style="color:${colorOf(p.branch)}">${p.branch}<small>${p.branchKo}</small></div>
      <div class="god">${p.branchGod}</div>
      <div class="meta">${p.stage}</div>
      <div class="meta jj">${p.hidden.join('')}</div>
    </div>`;
  }).join('');
  const notes = ['칸은 위에서 아래로 십성, 천간, 지지, 십성, 십이운성, 지장간 순서입니다.'], t = c.time;
  if (t) notes.push(`입력한 ${hm(c.input)}은 서울의 해 위치로는 ${hm(t.solar)}이라 ‘${c.pillarInfo.hour.branchKo}시’로 봤습니다(${t.shift}분 차이).${t.tz830 ? ' 당시 한국 표준시는 지금보다 30분 느렸고, 그 차이도 반영했습니다.' : ''} 서울 기준 평균값이라 태어난 지역과 계절에 따라 몇 분 다를 수 있습니다.`);
  if (c.hourSensitivity) {
    const label = { strength: '힘의 세기(신강약)', yongsin: '필요한 기운(용신)', gyeokguk: '타고난 방식(격국)' };
    notes.push('태어난 시간을 몰라 열두 시간대를 모두 넣어 봤습니다.<br>' + Object.entries(c.hourSensitivity).map(([k, v]) =>
      `<b>${label[k]}</b>: ${v.stable ? `어느 시간이든 ${v.base}` : `시간에 따라 달라짐 — ${v.values.map(x => `${x.value} ${x.count}번`).join(', ')}`}`).join('<br>'));
  }
  return fold('사주 여덟 글자', '명식', `<div class="pillars-grid">${cols}</div>${notes.map(n => `<p class="mini-note">${n}</p>`).join('')}`);
}

function pillarCard(c) {
  return fold('글자 하나씩 풀이', '', `<div class="pr-list">${T.pillarReadings(c).map(pr => `<div class="pr-block">
      <div class="pr-head"><span class="pr-gz">${pr.unknown ? '?' : `<span style="color:${colorOf(pr.stem)}">${pr.stem}</span><span style="color:${colorOf(pr.branch)}">${pr.branch}</span>`}</span><span class="pr-title">${pr.gung} · ${pr.label}</span></div>
      <div class="pr-life">${pr.life}</div>
      ${pr.lines.map(l => `<p>${l}</p>`).join('')}
    </div>`).join('')}</div>`);
}

function relationsCard(c) {
  const r = T.relationsReading(c);
  const items = r.items.map(it => {
    const cls = it.kind === '합' ? 'rel-hap' : it.kind === '충' ? 'rel-chung' : 'rel-hyeong';
    return `<div class="rel-chip ${cls}">
      <div class="rel-top"><span class="rel-gl">${it.glyphs}</span> <b>${it.type}</b> <span class="rel-where">${it.where}</span></div>
      <p>${it.desc}</p></div>`;
  }).join('');
  return fold('글자끼리의 관계', '합·충·형', `<div class="prose">${r.lines.map(l => `<p>${l}</p>`).join('')}</div>
    ${items ? `<div class="rel-list">${items}</div>` : ''}
    <p class="mini-note">글자 조합만 보고 표시했습니다. 두 글자가 실제로 다른 기운으로 바뀌는지(합화)는 따로 판단하지 않습니다.</p>`);
}

function sinsalCard(c) {
  const by = new Map();
  c.sinsal.forEach(s => { const x = by.get(s.name) || { ...s, pos: [] }; x.pos.push(s.pos); by.set(s.name, x); });
  const chips = [...by.values()].map(s => `<div class="sinsal-chip"><b>${s.name}</b> <span>${s.pos.join('·')}</span><p>${s.desc}</p></div>`).join('');
  return fold('사주에 붙는 별명', '신살', chips
    ? `<p class="mini-note">재미로 보는 참고 항목입니다. 이름이 무서워도 나쁜 일이 정해졌다는 뜻은 아닙니다.</p><div class="sinsal-list">${chips}</div>`
    : '<p class="mini-note">이 앱이 보는 주요 신살은 없습니다.</p>');
}

function summaryCard(c) {
  return fold('전문 용어로 본 종합', '격국·신강약·용신', `<div class="prose">${T.comprehensiveSummary(c).map(l => `<p>${l}</p>`).join('')}</div>`);
}

// ── 탭2: 돈·일·사랑·건강 ──
const LUCK_ICON = { wealth: 'fa-coins', career: 'fa-briefcase', love: 'fa-heart', health: 'fa-heart-pulse' };
const itemHtml = i => `<li>
    <p class="it-t">${i.text}${i.label ? ` <span class="jstat jstat-${i.cls}">${i.label}</span>` : ''}</p>
    ${[i.why, ...(i.notes || []), i.when].filter(Boolean).map(t => `<p class="it-w">${t}</p>`).join('')}
    ${i.caution ? `<p class="it-c"><b>조심할 일</b> ${i.caution}</p>` : ''}
  </li>`;
function renderLuckTab(L) {
  const kid = L.wealth.band === 'kid';
  const cards = Object.values(L).map(r => {
    const terms = r.items.flatMap(i => (i.term || '').split(/[·:]/)).map(t => t.trim());
    return `<div class="card luck-card no-easy" id="luck-${r.key}">
      <div class="luck-head"><h2><i class="fas ${LUCK_ICON[r.key]}"></i> ${r.title}</h2>
        ${r.showScore ? `<span class="grade ${r.grade.cls}">${r.grade.label} · ${r.score}점</span>` : ''}</div>
      ${r.showScore ? `<div class="gauge"><div class="gauge-fill ${r.grade.cls}" data-w="${r.score}%"></div></div>` : ''}
      <ul class="luck-lines">${r.items.map(itemHtml).join('')}</ul>
      ${r.note ? `<p class="mini-note">${r.note}</p>` : ''}
      ${r.lines.length ? `<details class="why"><summary>전문가용 근거</summary><ul class="luck-lines ev">${r.lines.map(l => `<li>${l}</li>`).join('')}</ul>${termList(r.lines.join(' '), terms)}</details>` : ''}
    </div>`;
  }).join('');
  return `<p class="mini-note top-note"><span class="jstat jstat-ok">뚜렷함</span> 근거가 분명함 <span class="jstat jstat-cond">반반</span> 반대되는 점도 있음 <span class="jstat jstat-hold">참고</span> 가볍게 볼 것${kid ? '' : '<br>점수는 이 앱이 정한 기준이라, 다른 사람과 견주는 용도가 아닙니다.'}</p>
    ${cards}<p class="disclaimer">건강 풀이는 전통적인 관점의 참고입니다. 의학적 진단이 아니니, 몸이 불편하면 꼭 병원에서 확인하세요.</p>`;
}

// ── 탭3: 올해와 앞으로 ──
function renderTimeTab(c) {
  const now = T.thisYearOf(c), past = T.pastReading(c), fut = T.futureReading(c);
  const yearCard = y => { const r = T.yearReading(c, y);
    return `<div class="card no-easy"><div class="luck-head"><h2>${r.word} <span class="h2-sub">${y}년 ${r.ganzhi}·${r.animal}띠 해</span></h2>${lvBadge(r.level)}</div>
      <div class="prose">${r.lines.map(l => `<p>${l}</p>`).join('')}</div>${r.preNote ? `<p class="mini-note">${r.preNote}</p>` : ''}</div>`; };
  const P = l => l.map(x => `<p>${x}</p>`).join('');
  const se = c.daeun.startExact;
  const gods = c.daeun.list.map(T.daeunLine).map(d => `<tr><th>${d.range}</th><td>${d.ganzhi} · ${d.gods} · ${d.stage}</td></tr>`).join('');
  const years = c.seun.map(T.seunLine).map(d => `<tr><th>${d.year}년</th><td>${d.ganzhi} · ${d.gods}</td></tr>`).join('');
  return yearCard(now) + yearCard(now + 1) + monthCard(c) + `<div class="card no-easy">
    <h2>앞으로의 흐름</h2>
    <div class="prose">${P(fut.lines)}</div>
    <h3 class="sub">10년마다 바뀌는 큰 흐름</h3>
    ${daeunTimeline(c)}
    <h3 class="sub">해마다의 흐름</h3>
    ${seunTimeline(c)}
    <p class="mini-note">이 표는 다섯 기운만 보고 매긴 간단한 등급입니다. 내 사주 글자와 부딪히거나 어울리는지는 넣지 않았습니다. 해는 양력 2월 4일 무렵(입춘)에 바뀝니다.</p>
    <details class="why"><summary>전문가용 근거</summary>
      ${se ? `<p class="mini-note">첫 10년 운은 태어나서 ${se.years}년 ${se.months}개월 뒤(${se.ym})에 시작하고, 그 뒤 10년마다 바뀝니다. 나이는 바뀌는 날의 만 나이입니다.${c.input.hourUnknown ? ' 태어난 시간을 몰라 앞뒤로 두 달쯤 차이가 날 수 있습니다.' : ''}</p>` : ''}
      ${fut.stageNote ? `<p class="mini-note">${fut.stageNote}</p>` : ''}
      <table class="kv-table">${gods}</table><table class="kv-table yr">${years}</table>
      ${termList(gods + years, ['대운', '세운', '십이운성'])}</details>
  </div>` + `<div class="card no-easy"><h2>지나온 흐름</h2><div class="prose">${P(past.lines)}</div></div>`;
}

function monthCard(c) {
  const r = T.monthReading(c), P = l => l.map(x => `<p>${x}</p>`).join('');
  let y = r.cur.calYear;
  const rows = r.next.map(m => {
    const yr = m.calYear !== y ? `<h3 class="sub">${y = m.calYear}년</h3>` : '';
    return `${yr}<details class="mo"><summary><b>${m.month}월</b><span class="mo-w">${m.word}</span>${lvBadge(m.level)}</summary>
      <div class="mo-b">${P(m.lines)}<p class="mo-d">${m.span}</p></div></details>`;
  }).join('');
  const table = r.items.map(m => `<tr><th>${m.calYear}년 ${m.month}월</th><td>${m.ganzhi} · ${m.stemGod}·${m.branchGod} · ${m.stage}${m.meets.length ? ' · ' + m.meets.join('·') : ''}<br><small>${m.term} ${T.termTime(m.startMs)}부터</small></td></tr>`).join('');
  return `<div class="card no-easy" id="month-card"><h2>달마다의 흐름 <span class="h2-sub">월운</span></h2>
    <div class="mo-now"><div class="luck-head"><h3>지금 <span class="h2-sub">${r.cur.month}월의 기운 · ${r.cur.span}</span></h3>${lvBadge(r.cur.level)}</div>
      <div class="prose">${P(r.cur.lines)}</div>${r.preNote ? `<p class="mini-note">${r.preNote}</p>` : ''}</div>
    <h3 class="sub">앞으로 열두 달</h3>
    <div class="prose">${P(r.lines)}</div>
    <p class="mo-hint">달을 누르면 풀이가 나옵니다.</p>
    <div class="mo-list">${rows}</div>
    <p class="mini-note">달은 1일이 아니라 매달 4~8일 무렵(절기)에 바뀝니다. 달의 흐름은 10년과 한 해의 흐름보다 작게 봅니다. 등급은 다섯 기운만 보고 매겼고, 내 사주 글자와 부딪히는지는 글로만 적었습니다.</p>
    <details class="why"><summary>전문가용 근거</summary><table class="kv-table mo-t">${table}</table>${termList(table, ['월운', '절입', '십이운성'])}</details>
  </div>`;
}

const tlCell = (top, x, cls) => `<div class="tl-cell f-${x.fortune.level} ${cls}">
    <div class="tl-age">${top}</div>
    <div class="tl-gz"><span style="color:${colorOf(x.stem)}">${x.stem}</span><span style="color:${colorOf(x.branch)}">${x.branch}</span></div>
    <div class="tl-mark">${LEVEL_EASY[x.fortune.level]}</div></div>`;
const tlWrap = (cells, label) => `<p class="tl-hint">옆으로 밀어 보세요</p><div class="tl-wrap"><div class="timeline" tabindex="0" role="group" aria-label="${label}">${cells}</div></div>`;
function daeunTimeline(c) {
  const i0 = c.daeun.currentIdx;
  return tlWrap(c.daeun.list.map((d, i) => tlCell(`${i === i0 ? '지금 ' : ''}${d.age}세<br><small>${d.startYM.slice(0, 4)}년~</small>`, d, i === i0 ? 'current' : i < i0 ? 'past' : '')).join(''), '10년 흐름');
}
function seunTimeline(c) {
  const y0 = T.thisYearOf(c);
  return tlWrap(c.seun.map(x => tlCell(`${x.year}년`, x, x.year === y0 ? 'current' : '')).join(''), '해마다의 흐름');
}

// 여기까지 모두 준비된 뒤에 누를 수 있게 한다(코드가 뜨기 전에 누르면 입력이 날아간다)
Object.assign(document.getElementById('go-btn'), { disabled: false, type: 'submit', onclick: null, textContent: '분석하기 ✨' });
