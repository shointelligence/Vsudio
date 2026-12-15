/*
 * VRM Tracker Studio - state.js
 * Copyright (c) 2026 Developer. MIT License.
 * モジュール間で共有する状態と、通知（トースト・ステータス）。
 */

export const state = {
  currentVRM: null,
  faceRunning: false,
  emoteOverride: 'auto',   // 'auto' | 'neutral' | 'happy' | 'angry' | 'sad' | 'surprised'
  smoothRate: 9,
  face: {
    hasFace: false,
    lastSeen: 0,
    raw: { yaw: 0, pitch: 0, roll: 0 },   // MediaPipeの生の姿勢
    bs: {}                                 // ブレンドシェイプ
  },
  calib: { yaw: 0, pitch: 0, roll: 0 }    // 正面リセット時の基準値
};

let toastTimer = null;

export function toast(msg, ms = 2200) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

export function setStatus(msg) {
  document.getElementById('status').textContent = msg;
}
