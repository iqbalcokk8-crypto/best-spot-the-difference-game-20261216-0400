// FIELDNOTES — 8 Expeditions, 72 Fair Differences.
// A spot-the-difference atlas: click either plate to circle a change,
// hunt with mouse or full keyboard, magnifier and hints at a price.

import { EXPEDITIONS, TOTAL_DIFFERENCES } from '../scenes/expeditions.js';
import { renderPlate, overlaySvg, VIEW_W, VIEW_H } from '../core/render.js';
import { sfx } from '../core/audio.js';

const TIME_PER_PLATE = 120;
const HINTS_PER_PLATE = 3;
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

const els = {
  kicker: document.getElementById('expedition-kicker'),
  name: document.getElementById('expedition-name'),
  note: document.getElementById('expedition-note'),
  found: document.getElementById('stat-found'),
  remaining: document.getElementById('stat-remaining'),
  time: document.getElementById('stat-time'),
  timeFill: document.getElementById('time-fill'),
  score: document.getElementById('stat-score'),
  streak: document.getElementById('stat-streak'),
  hints: document.getElementById('stat-hints'),
  atlas: document.getElementById('stat-atlas'),
  panelA: document.getElementById('panel-a'),
  panelB: document.getElementById('panel-b'),
  panels: document.getElementById('panels'),
  log: document.getElementById('found-log'),
  nav: document.getElementById('atlas-nav'),
  lens: document.getElementById('lens'),
  lensView: document.getElementById('lens-view'),
  toast: document.getElementById('toast'),
  overlay: document.getElementById('overlay'),
  status: document.getElementById('status'),
  btnMagnifier: document.getElementById('btn-magnifier'),
  btnHint: document.getElementById('btn-hint'),
  btnPause: document.getElementById('btn-pause'),
  btnRestart: document.getElementById('btn-restart'),
  btnNext: document.getElementById('btn-next'),
};

const progress = new Map(); // sceneId -> { found:Set, order:[], completed, stars }
for (const scene of EXPEDITIONS) {
  progress.set(scene.id, { found: new Set(), order: [], completed: false, stars: 0 });
}

const state = {
  sceneIndex: 0,
  timeLeft: TIME_PER_PLATE,
  score: 0,
  streak: 0,
  hintsLeft: HINTS_PER_PLATE,
  hintsUsed: 0,
  paused: false,
  finished: false,
  magnifier: false,
  hintId: null,
  hintTimer: 0,
  reticle: null,
  reticlePanel: 'A',
  toastTimer: 0,
  lastTickSecond: TIME_PER_PLATE,
};

function scene() { return EXPEDITIONS[state.sceneIndex]; }
function prog() { return progress.get(scene().id); }
function atlasFound() {
  let total = 0;
  for (const p of progress.values()) total += p.found.size;
  return total;
}

function announce(text) { els.status.textContent = text; }

function toast(text, ms = 1900) {
  els.toast.textContent = text;
  els.toast.hidden = false;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => { els.toast.hidden = true; }, ms);
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function render() {
  const sc = scene();
  const p = prog();
  els.kicker.textContent = `EXPEDITION ${String(state.sceneIndex + 1).padStart(2, '0')} / 08`;
  els.name.textContent = sc.name;
  els.note.textContent = sc.note;
  const overlay = overlaySvg(sc, p.found, state.hintId, state.reticle);
  els.panelA.innerHTML = renderPlate(sc, 'A', 'a') + overlay;
  els.panelB.innerHTML = renderPlate(sc, 'B', 'b') + overlay;
  els.found.textContent = `${p.found.size} / ${sc.differences.length}`;
  els.remaining.textContent = String(sc.differences.length - p.found.size);
  els.time.textContent = formatTime(state.timeLeft);
  els.timeFill.style.width = `${(state.timeLeft / TIME_PER_PLATE) * 100}%`;
  els.timeFill.classList.toggle('low', state.timeLeft <= 20);
  els.score.textContent = String(state.score);
  els.streak.textContent = `×${state.streak}`;
  els.hints.textContent = String(state.hintsLeft);
  els.atlas.textContent = `${atlasFound()} / ${TOTAL_DIFFERENCES}`;
  els.btnMagnifier.classList.toggle('on', state.magnifier);
  if (p.order.length === 0) {
    els.log.innerHTML = '<li class="log-empty">Nothing circled yet. Study both plates, then click either one.</li>';
  } else {
    els.log.innerHTML = p.order.map((id) => {
      const diff = sc.differences.find((d) => d.id === id);
      const num = sc.differences.indexOf(diff) + 1;
      return `<li><strong>${num}.</strong> ${diff.label}</li>`;
    }).join('');
  }
  renderNav();
}

function renderNav() {
  els.nav.innerHTML = EXPEDITIONS.map((sc, i) => {
    const p = progress.get(sc.id);
    const stars = '★'.repeat(p.stars) + '☆'.repeat(3 - p.stars);
    const cls = ['atlas-chip', i === state.sceneIndex ? 'active' : '', p.completed ? 'done' : ''].join(' ');
    return `<button type="button" class="${cls}" data-scene="${i}">${String(i + 1).padStart(2, '0')} ${sc.name} <span class="chip-stars">${p.completed ? stars : `${p.found.size}/9`}</span></button>`;
  }).join('');
  for (const chip of els.nav.querySelectorAll('.atlas-chip')) {
    chip.addEventListener('click', () => loadScene(Number(chip.dataset.scene)));
  }
}

function loadScene(index, keepScore = false) {
  state.sceneIndex = ((index % EXPEDITIONS.length) + EXPEDITIONS.length) % EXPEDITIONS.length;
  state.timeLeft = TIME_PER_PLATE;
  state.streak = 0;
  state.hintsLeft = HINTS_PER_PLATE;
  state.hintsUsed = 0;
  state.paused = false;
  state.finished = false;
  state.hintId = null;
  state.reticle = null;
  if (!keepScore) state.score = 0;
  hideOverlay();
  render();
  announce(`${scene().name}. ${scene().differences.length - prog().found.size} differences remain.`);
}

function restartPlate() {
  const p = prog();
  p.found.clear();
  p.order = [];
  p.completed = false;
  loadScene(state.sceneIndex);
  toast('Plate reset — fresh eyes, same nine changes');
}

function guessAt(x, y, panelEl) {
  if (state.paused || state.finished) return;
  const sc = scene();
  const p = prog();
  const hit = sc.differences.find((d) => !p.found.has(d.id)
    && Math.hypot(x - d.x, y - d.y) <= d.r + 6);
  if (hit) {
    p.found.add(hit.id);
    p.order.push(hit.id);
    state.streak += 1;
    const gained = 100 + Math.min(state.streak - 1, 6) * 25;
    state.score += gained;
    if (state.hintId === hit.id) state.hintId = null;
    sfx.found(state.streak);
    toast(`Found ${p.found.size}/9 · +${gained} — ${hit.label}`);
    announce(`Found. ${hit.label}. ${sc.differences.length - p.found.size} remain.`);
    render();
    if (p.found.size === sc.differences.length) completePlate();
    return;
  }
  const already = sc.differences.some((d) => p.found.has(d.id)
    && Math.hypot(x - d.x, y - d.y) <= d.r + 6);
  if (already) {
    toast('Already circled — keep hunting');
    return;
  }
  state.streak = 0;
  state.timeLeft = Math.max(0, state.timeLeft - 3);
  sfx.wrong();
  toast('Not there · −3 seconds, streak reset');
  announce('Wrong guess. Three seconds lost.');
  panelEl.classList.remove('shake');
  void panelEl.offsetWidth;
  panelEl.classList.add('shake');
  render();
  if (state.timeLeft <= 0) timeUp();
}

function useHint() {
  if (state.paused || state.finished) return;
  const sc = scene();
  const p = prog();
  const remaining = sc.differences.filter((d) => !p.found.has(d.id));
  if (remaining.length === 0) return;
  if (state.hintsLeft <= 0) {
    toast('No hints left on this plate');
    return;
  }
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - 75);
  state.hintId = remaining[0].id;
  sfx.hint();
  toast('Hint · −75 — the gold ring holds a change, somewhere inside');
  render();
  clearTimeout(state.hintTimer);
  state.hintTimer = setTimeout(() => { state.hintId = null; render(); }, 3200);
}

function starsFor() {
  if (state.hintsUsed === 0 && state.timeLeft >= 45) return 3;
  if (state.hintsUsed <= 1 && state.timeLeft >= 20) return 2;
  return 1;
}

function completePlate() {
  const sc = scene();
  const p = prog();
  const timeBonus = Math.round(state.timeLeft) * 2;
  state.score += 300 + timeBonus;
  state.finished = true;
  p.completed = true;
  p.stars = Math.max(p.stars, starsFor());
  sfx.complete();
  render();
  const doneCount = [...progress.values()].filter((v) => v.completed).length;
  const atlasDone = doneCount === EXPEDITIONS.length;
  showOverlay(`
    <div class="stamp">${atlasDone ? 'ATLAS COMPLETE' : 'EXPEDITION COMPLETE'}</div>
    <h2>${sc.name} — all 9 found</h2>
    <p class="big-score">${state.score} pts</p>
    <p>${'★'.repeat(p.stars)}${'☆'.repeat(3 - p.stars)} · completion +300 · time bonus +${timeBonus} · atlas ${atlasFound()}/${TOTAL_DIFFERENCES} differences, ${doneCount}/8 expeditions</p>
    <p>${atlasDone ? 'Every plate in FIELDNOTES is circled. The atlas is yours.' : 'The next plate is already waiting in the atlas.'}</p>
    <button type="button" data-action="next">${atlasDone ? 'Revisit expedition 01' : 'Next expedition'} (N)</button>
    <button type="button" class="secondary" data-action="replay">Replay this plate</button>`);
  announce(`${sc.name} complete. Score ${state.score}.`);
}

function timeUp() {
  if (state.finished) return;
  state.finished = true;
  const sc = scene();
  const p = prog();
  sfx.wrong();
  showOverlay(`
    <div class="stamp">TIME UP</div>
    <h2>${sc.name} — ${p.found.size}/9 circled</h2>
    <p>${sc.differences.length - p.found.size} changes stayed hidden this time. Score so far: <strong>${state.score} pts</strong>.</p>
    <button type="button" data-action="reveal">Reveal the rest</button>
    <button type="button" data-action="replay">Try again</button>
    <button type="button" class="secondary" data-action="next">Next expedition (N)</button>`);
  announce(`Time up. ${p.found.size} of 9 found.`);
}

function revealRest() {
  const p = prog();
  for (const diff of scene().differences) {
    if (!p.found.has(diff.id)) { p.found.add(diff.id); p.order.push(diff.id); }
  }
  hideOverlay();
  render();
  toast('All nine revealed — study them, then replay');
}

function showOverlay(html) {
  els.overlay.innerHTML = `<div class="overlay-card">${html}</div>`;
  els.overlay.hidden = false;
  for (const btn of els.overlay.querySelectorAll('button')) {
    btn.addEventListener('click', () => overlayAction(btn.dataset.action));
  }
}
function hideOverlay() { els.overlay.hidden = true; els.overlay.innerHTML = ''; }

function overlayAction(action) {
  if (action === 'next') loadScene(state.sceneIndex + 1);
  else if (action === 'replay') restartPlate();
  else if (action === 'reveal') revealRest();
  else if (action === 'resume') togglePause(false);
}

function togglePause(force) {
  if (state.finished) return;
  state.paused = force !== undefined ? force : !state.paused;
  if (state.paused) {
    showOverlay(`
      <div class="stamp">PAUSED</div>
      <h2>${scene().name}</h2>
      <p>${prog().found.size}/9 found · ${formatTime(state.timeLeft)} left · ${state.score} pts. The plates wait for you.</p>
      <button type="button" data-action="resume">Resume (P)</button>
      <button type="button" class="secondary" data-action="replay">Restart plate</button>`);
  } else {
    hideOverlay();
  }
  render();
}

// ---- pointer input + magnifier lens -------------------------------------

function platePoint(event, panelEl) {
  const rect = panelEl.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    rect,
  };
}

function moveLens(clientX, clientY, panelEl, variant) {
  if (!state.magnifier) return;
  const point = platePoint({ clientX, clientY }, panelEl);
  const wrapRect = els.panels.getBoundingClientRect();
  els.lens.hidden = false;
  els.lens.style.left = `${clientX - wrapRect.left}px`;
  els.lens.style.top = `${clientY - wrapRect.top}px`;
  // A cropped viewBox of the same plate is a true 2x magnifier.
  const crop = 150;
  const vx = Math.max(0, Math.min(VIEW_W - crop, point.x - crop / 2));
  const vy = Math.max(0, Math.min(VIEW_H - crop, point.y - crop / 2));
  const svg = renderPlate(scene(), variant, `lens-${variant}`)
    .replace(`viewBox="0 0 ${VIEW_W} ${VIEW_H}"`, `viewBox="${vx} ${vy} ${crop} ${crop}"`);
  els.lensView.innerHTML = svg;
}

function bindPanel(panelEl, variant) {
  panelEl.addEventListener('click', (event) => {
    const point = platePoint(event, panelEl);
    state.reticle = { x: Math.round(point.x), y: Math.round(point.y) };
    state.reticlePanel = variant;
    guessAt(point.x, point.y, panelEl);
    moveLens(event.clientX, event.clientY, panelEl, variant);
  });
  panelEl.addEventListener('mousemove', (event) => moveLens(event.clientX, event.clientY, panelEl, variant));
  panelEl.addEventListener('mouseleave', () => { els.lens.hidden = true; });
  panelEl.addEventListener('focus', () => { state.reticlePanel = variant; });
}
bindPanel(els.panelA, 'A');
bindPanel(els.panelB, 'B');

function setMagnifier(on) {
  state.magnifier = on;
  if (!on) els.lens.hidden = true;
  else if (state.reticle) showLensAtReticle();
  toast(on ? 'Magnifier on · 2× — move over either plate' : 'Magnifier off');
  render();
}

function showLensAtReticle() {
  const panelEl = state.reticlePanel === 'A' ? els.panelA : els.panelB;
  const rect = panelEl.getBoundingClientRect();
  const clientX = rect.left + (state.reticle.x / VIEW_W) * rect.width;
  const clientY = rect.top + (state.reticle.y / VIEW_H) * rect.height;
  moveLens(clientX, clientY, panelEl, state.reticlePanel);
}

// ---- keyboard play --------------------------------------------------------

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { setMagnifier(!state.magnifier); return; }
  if (key === 'h') { useHint(); return; }
  if (key === 'p') { togglePause(); return; }
  if (key === 'n') { loadScene(state.sceneIndex + 1); return; }
  if (key === 'escape') {
    if (state.magnifier) setMagnifier(false);
    else if (state.paused) togglePause(false);
    else togglePause(true);
    return;
  }
  if (key === 'tab') {
    event.preventDefault();
    state.reticlePanel = state.reticlePanel === 'A' ? 'B' : 'A';
    if (!state.reticle) state.reticle = { x: VIEW_W / 2, y: VIEW_H / 2 };
    (state.reticlePanel === 'A' ? els.panelA : els.panelB).focus();
    toast(`Reticle on plate ${state.reticlePanel} — arrows move, Enter guesses`);
    render();
    if (state.magnifier) showLensAtReticle();
    return;
  }
  const step = event.shiftKey ? 48 : 18;
  const moves = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] };
  if (moves[key]) {
    event.preventDefault();
    if (!state.reticle) state.reticle = { x: VIEW_W / 2, y: VIEW_H / 2 };
    state.reticle.x = Math.max(8, Math.min(VIEW_W - 8, state.reticle.x + moves[key][0]));
    state.reticle.y = Math.max(8, Math.min(VIEW_H - 8, state.reticle.y + moves[key][1]));
    render();
    if (state.magnifier) showLensAtReticle();
    return;
  }
  if (key === 'enter' && state.reticle) {
    event.preventDefault();
    guessAt(state.reticle.x, state.reticle.y, state.reticlePanel === 'A' ? els.panelA : els.panelB);
  }
});

els.btnMagnifier.addEventListener('click', () => setMagnifier(!state.magnifier));
els.btnHint.addEventListener('click', useHint);
els.btnPause.addEventListener('click', () => togglePause());
els.btnRestart.addEventListener('click', restartPlate);
els.btnNext.addEventListener('click', () => loadScene(state.sceneIndex + 1));

// ---- clock ----------------------------------------------------------------

setInterval(() => {
  if (state.paused || state.finished || shotMode) return;
  state.timeLeft = Math.max(0, state.timeLeft - 0.25);
  const whole = Math.ceil(state.timeLeft);
  if (whole !== state.lastTickSecond) {
    state.lastTickSecond = whole;
    if (whole <= 10 && whole > 0) sfx.tick();
  }
  els.time.textContent = formatTime(state.timeLeft);
  els.timeFill.style.width = `${(state.timeLeft / TIME_PER_PLATE) * 100}%`;
  els.timeFill.classList.toggle('low', state.timeLeft <= 20);
  if (state.timeLeft <= 0) timeUp();
}, 250);

// ---- deterministic screenshot staging (?shot=1..4) --------------------------

function stageShot(which) {
  const presets = {
    1: { scene: 0, found: [1, 4, 6], score: 375, time: 94, streak: 3, hints: 3 },
    2: { scene: 1, found: [0, 2, 4, 6, 8], score: 725, time: 71, streak: 5, hints: 2 },
    3: { scene: 2, found: [0, 2, 4, 6], score: 550, time: 83, streak: 4, hints: 3, lensAt: 8 },
    4: { scene: 7, found: [0, 1, 2, 3, 4, 5, 6, 7, 8], score: 1480, time: 47, streak: 9, hints: 2, complete: true },
  };
  const preset = presets[which];
  if (!preset) return false;
  if (preset.complete) {
    for (const sc of EXPEDITIONS.slice(0, 7)) {
      const p = progress.get(sc.id);
      p.completed = true;
      p.stars = 3;
      for (const d of sc.differences) { p.found.add(d.id); p.order.push(d.id); }
    }
  }
  loadScene(preset.scene);
  const p = prog();
  for (const idx of preset.found) {
    const diff = scene().differences[idx];
    p.found.add(diff.id);
    p.order.push(diff.id);
  }
  state.score = preset.score;
  state.timeLeft = preset.time;
  state.streak = preset.streak;
  state.hintsLeft = preset.hints;
  render();
  if (preset.lensAt !== undefined) {
    const diff = scene().differences[preset.lensAt];
    state.magnifier = true;
    state.reticle = { x: diff.x, y: diff.y };
    state.reticlePanel = 'B';
    render();
    showLensAtReticle();
  }
  if (preset.complete) {
    p.completed = true;
    p.stars = 3;
    state.finished = true;
    render();
    showOverlay(`
      <div class="stamp">ATLAS COMPLETE</div>
      <h2>Orbit Seed Vault — all 9 found</h2>
      <p class="big-score">${state.score} pts</p>
      <p>★★★ · completion +300 · time bonus +94 · atlas 72/72 differences, 8/8 expeditions</p>
      <p>Every plate in FIELDNOTES is circled. The atlas is yours.</p>
      <button type="button" data-action="next">Revisit expedition 01 (N)</button>
      <button type="button" class="secondary" data-action="replay">Replay this plate</button>`);
  }
  return true;
}

const startScene = Number(params.get('scene') || 0);
if (!stageShot(Number(shotMode))) loadScene(Number.isInteger(startScene) ? startScene : 0);
window.__shotReady = true;
window.__fieldnotes = { state, progress, EXPEDITIONS, loadScene, guessAt };
