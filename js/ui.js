/*
 * VRM Tracker Studio - ui.js
 * Copyright (c) 2026 Developer. MIT License.
 * パネルのUI制御（ボタン・キーボード・ドラッグ＆ドロップ・モーダル）。
 *
 * このファイルは CDN のライブラリに依存しません。
 * 3D・カメラ関連の処理は押したときに遅延読み込みするため、
 * ライブラリの読み込みに失敗してもパネルのボタンは反応します。
 */
import { CONSENT_KEY } from './config.js';
import { state, toast } from './state.js';

const $ = id => document.getElementById(id);
const qsa = sel => [...document.querySelectorAll(sel)];

// 要素が存在する場合だけイベントを登録（1つ欠けても他の初期化を止めない）
function on(id, evt, fn) {
  const el = $(id);
  if (el) el.addEventListener(evt, fn);
  else console.warn(`#${id} が見つかりません`);
}

// 3D・カメラ関連のモジュールを押したときに読み込んで関数を実行
async function call(path, fnName, ...args) {
  try {
    const mod = await import(path);
    return mod[fnName](...args);
  } catch (e) {
    console.error(e);
    toast('この機能を読み込めませんでした。ネットワーク接続を確認してください', 4000);
  }
}

/* ---------- モーダル ---------- */
const showModal = id => $(id)?.classList.add('show');
const hideModal = id => $(id)?.classList.remove('show');

/* ---------- 表情 ---------- */
export function setEmote(name) {
  state.emoteOverride = name;
  qsa('[data-emote]').forEach(b => b.classList.toggle('active', b.dataset.emote === name));
}

/* ---------- 配信モード・プレビュー ---------- */
function toggleStream(force) {
  const on = force ?? !document.body.classList.contains('stream');
  document.body.classList.toggle('stream', on);
  $('btnStream')?.classList.toggle('active', on);
  toast(on ? '配信モード ON（Hで戻す）' : '配信モード OFF');
}

function togglePreview() {
  const hidden = $('previewBox')?.classList.toggle('hidden');
  $('btnPreview')?.classList.toggle('active', !hidden);
}

/* ---------- ドラッグ＆ドロップ ---------- */
function bindDragDrop() {
  const overlay = $('dropOverlay');
  let depth = 0;
  window.addEventListener('dragenter', e => {
    e.preventDefault();
    depth++;
    overlay?.classList.add('show');
  });
  window.addEventListener('dragleave', e => {
    e.preventDefault();
    depth = Math.max(0, depth - 1);
    if (depth === 0) overlay?.classList.remove('show');
  });
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('drop', e => {
    e.preventDefault();
    depth = 0;
    overlay?.classList.remove('show');
    const f = e.dataTransfer?.files?.[0];
    if (f) call('./vrm-loader.js', 'loadFile', f);
  });
}

/* ---------- キーボード ---------- */
function bindKeys() {
  const EMOTE_KEYS = ['neutral', 'happy', 'angry', 'sad', 'surprised'];
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'h') toggleStream();
    else if (k === 'c') call('./tracking.js', 'calibrate');
    else if (k === '0') setEmote('auto');
    else if ('12345'.includes(k)) setEmote(EMOTE_KEYS[Number(k) - 1]);
  });
}

/* ---------- 初期化 ---------- */
export function initUI() {
  // モデル
  on('btnPick', 'click', () => $('fileInput')?.click());
  on('dropMini', 'click', () => $('fileInput')?.click());
  on('fileInput', 'change', e => {
    const f = e.target.files?.[0];
    if (f) call('./vrm-loader.js', 'loadFile', f);
  });
  on('btnTPoseFix', 'click', () => call('./vrm-loader.js', 'reapplyRestPose'));

  // カメラ
  on('btnCam', 'click', () => call('./tracking.js', 'toggleCamera'));
  on('btnCalib', 'click', () => call('./tracking.js', 'calibrate'));
  on('rngSmooth', 'input', e => {
    state.smoothRate = Number(e.target.value);
    const v = state.smoothRate;
    const label = $('lblSmooth');
    if (label) label.textContent = v < 7 ? '弱' : v < 14 ? '中' : '強';
  });

  // 背景・カメラワーク・表情
  qsa('[data-bg-btn]').forEach(b =>
    b.addEventListener('click', () => call('./scene.js', 'setBackground', b.dataset.bgBtn)));
  qsa('[data-preset]').forEach(b =>
    b.addEventListener('click', () => call('./scene.js', 'setPreset', b.dataset.preset)));
  qsa('[data-emote]').forEach(b =>
    b.addEventListener('click', () => setEmote(b.dataset.emote)));

  // 表示
  on('btnStream', 'click', () => toggleStream());
  on('btnPreview', 'click', togglePreview);

  // 利用規約・同意
  on('btnTerms', 'click', () => showModal('modalTerms'));
  on('btnTermsClose', 'click', () => hideModal('modalTerms'));
  on('modalTerms', 'click', e => { if (e.target.id === 'modalTerms') hideModal('modalTerms'); });
  on('btnConsentFull', 'click', () => { hideModal('modalConsent'); showModal('modalTerms'); });
  on('btnConsentOk', 'click', () => {
    try { localStorage.setItem(CONSENT_KEY, '1'); } catch (_) { /* 保存不可の環境では無視 */ }
    hideModal('modalConsent');
    toast('ご利用ありがとうございます');
  });

  bindDragDrop();
  bindKeys();

  // 初回同意の確認
  let agreed = false;
  try { agreed = !!localStorage.getItem(CONSENT_KEY); } catch (_) { agreed = false; }
  if (!agreed) showModal('modalConsent');

  setEmote('auto');
}
