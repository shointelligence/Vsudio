/*
 * VRM Tracker Studio - config.js
 * Copyright (c) 2026 Developer. MIT License.
 */

// 調整用パラメータ（環境に合わせて変更可能）
export const CFG = {
  headGain: 0.9,       // 頭の追従量
  neckGain: 0.45,      // 首の追従量
  yawSign: 1,          // 左右が逆に見える場合は -1
  pitchSign: 1,        // 上下が逆に見える場合は -1
  rollSign: 1,         // 傾きが逆に見える場合は -1
  armAngle: 1.25,      // 腕を下ろす角度（rad）。上がってしまう場合は符号を反転
  exprRate: 14,        // 表情の補間速度
  breathSpeed: 1.6,    // 呼吸の速さ
  breathAmp: 0.025,    // 呼吸の振れ幅（rad）
  gazeRange: 0.9       // 視線の動く範囲（m）
};

export const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
export const WASM_BASE =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';

export const CONSENT_KEY = 'vrm_tracker_agreed_v1';

export const BG = {
  green:  { color: 0x00ff00, alpha: 1 },
  blue:   { color: 0x0000ff, alpha: 1 },
  alpha:  { color: 0x000000, alpha: 0 },
  studio: { color: 0x000000, alpha: 0 }
};

export const PRESETS = {
  bust: { pos: [0, 1.35, 1.1], target: [0, 1.3, 0] },
  full: { pos: [0, 1.0, 3.2],  target: [0, 0.95, 0] },
  face: { pos: [0, 1.5, 0.55], target: [0, 1.5, 0] }
};

export const EMOTES = ['neutral', 'happy', 'angry', 'sad', 'surprised'];
export const BROW_CANDIDATES = ['browUp', 'brow_up', 'Brow_Up', 'Brows_Up', 'mayu_up', 'Mayu_Up'];
