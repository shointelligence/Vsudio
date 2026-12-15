/*
 * VRM Tracker Studio - animator.js
 * Copyright (c) 2026 Developer. MIT License.
 * 頭・首・呼吸・まばたき・口・眉・視線・表情の毎フレーム更新。
 */
import * as THREE from 'three';
import { CFG, EMOTES, BROW_CANDIDATES } from './config.js';
import { state } from './state.js';
import { lookTarget } from './scene.js';

const clamp01 = v => THREE.MathUtils.clamp(v, 0, 1);
const b = n => state.face.bs[n] ?? 0;

// 頭の平滑化状態（Lerp：ノイズをなだらかに）
const smooth = { yaw: 0, pitch: 0, roll: 0 };

// 回転（Slerp）用の一時オブジェクト（毎フレームの生成を避ける）
const tmpEuler = new THREE.Euler();
const headQ = new THREE.Quaternion();
const neckQ = new THREE.Quaternion();
const headPos = new THREE.Vector3();
const gazeGoal = new THREE.Vector3();

const blink = { t: 0, next: 2 + Math.random() * 3 };
const mouthTarget = { aa: 0, ih: 0, ou: 0, ee: 0, oh: 0 };
const mouthCur    = { aa: 0, ih: 0, ou: 0, ee: 0, oh: 0 };
const emoCur      = { neutral: 1, happy: 0, angry: 0, sad: 0, surprised: 0 };
const gaze = { x: 0, y: 0 };
const brow = { v: 0 };
let browName = null;

// モデル切替時に眉表情の検出をやり直す
export function resetAnimatorState() {
  browName = null;
}

function setExpr(name, v) {
  const em = state.currentVRM?.expressionManager;
  if (em && em.getExpression(name)) em.setValue(name, clamp01(v));
}

function findBrowExpr() {
  const em = state.currentVRM?.expressionManager;
  if (!em) return null;
  return BROW_CANDIDATES.find(n => em.getExpression(n)) ?? '';
}

/* ---------- 頭・首・呼吸・視線 ---------- */
export function updateBody(dt, t) {
  const vrm = state.currentVRM;
  if (!vrm) return;
  const h = vrm.humanoid;

  const hasFace = state.face.hasFace;
  const r = state.face.raw;
  const c = state.calib;
  const tgt = {
    yaw:   hasFace ? (r.yaw   - c.yaw)   * CFG.yawSign   : 0,
    pitch: hasFace ? (r.pitch - c.pitch) * CFG.pitchSign : 0,
    roll:  hasFace ? (r.roll  - c.roll)  * CFG.rollSign  : 0
  };

  // Lerp で平滑化（frame-rate非依存）
  smooth.yaw   = THREE.MathUtils.damp(smooth.yaw,   tgt.yaw,   state.smoothRate, dt);
  smooth.pitch = THREE.MathUtils.damp(smooth.pitch, tgt.pitch, state.smoothRate, dt);
  smooth.roll  = THREE.MathUtils.damp(smooth.roll,  tgt.roll,  state.smoothRate, dt);

  // Slerp で頭と首に適用
  const slerpK = 1 - Math.exp(-dt * 10);
  const head = h.getNormalizedBoneNode('head');
  const neck = h.getNormalizedBoneNode('neck');

  if (head) {
    tmpEuler.set(smooth.pitch * CFG.headGain, smooth.yaw * CFG.headGain, smooth.roll * CFG.headGain, 'YXZ');
    headQ.setFromEuler(tmpEuler);
    head.quaternion.slerp(headQ, slerpK);
  }
  if (neck) {
    tmpEuler.set(smooth.pitch * CFG.neckGain, smooth.yaw * CFG.neckGain, smooth.roll * CFG.neckGain, 'YXZ');
    neckQ.setFromEuler(tmpEuler);
    neck.quaternion.slerp(neckQ, slerpK);
  }

  // 呼吸（サイン波）
  const breath = Math.sin(t * CFG.breathSpeed);
  const chest = h.getNormalizedBoneNode('chest') ?? h.getNormalizedBoneNode('spine');
  const lSh = h.getNormalizedBoneNode('leftShoulder');
  const rSh = h.getNormalizedBoneNode('rightShoulder');
  if (chest) chest.rotation.x = breath * CFG.breathAmp;
  if (lSh) lSh.rotation.z = -breath * CFG.breathAmp * 1.6;
  if (rSh) rSh.rotation.z =  breath * CFG.breathAmp * 1.6;

  // 視線ターゲットを頭の前方へ追従
  if (head) head.getWorldPosition(headPos);
  else headPos.set(0, 1.4, 0);
  const gx = hasFace ? gaze.x : 0;
  const gy = hasFace ? gaze.y : 0;
  gazeGoal.set(
    headPos.x + gx * CFG.gazeRange,
    headPos.y + gy * CFG.gazeRange * 0.6,
    headPos.z + 2.0
  );
  lookTarget.position.lerp(gazeGoal, 1 - Math.exp(-dt * 12));
}

/* ---------- 表情（まばたき・口・眉・視線・感情） ---------- */
export function updateFace(dt) {
  const vrm = state.currentVRM;
  if (!vrm) return;
  const hasFace = state.face.hasFace;

  // まばたき（左右独立）。顔未検出時は自動まばたき
  let bL, bR;
  if (hasFace) {
    bL = b('eyeBlinkLeft');
    bR = b('eyeBlinkRight');
  } else {
    blink.t += dt;
    if (blink.t > blink.next) { blink.t = 0; blink.next = 2 + Math.random() * 3; }
    const v = blink.t < 0.14 ? Math.sin((blink.t / 0.14) * Math.PI) : 0;
    bL = bR = v;
  }
  setExpr('blinkLeft', bL);
  setExpr('blinkRight', bR);

  // 口（あ・い・う・え・お）：ブレンドシェイプからの近似
  if (hasFace) {
    const jaw = b('jawOpen');
    const funnel = (b('mouthFunnel') + b('mouthPucker')) / 2;
    const smile = (b('mouthSmileLeft') + b('mouthSmileRight')) / 2;
    mouthTarget.aa = jaw * (1 - funnel * 0.7);
    mouthTarget.ou = funnel * 0.9 * (1 - jaw * 0.5);
    mouthTarget.oh = funnel * jaw * 0.9;
    mouthTarget.ee = smile * (1 - jaw) * 0.7;
    mouthTarget.ih = smile * jaw * 0.5;
  } else {
    for (const k in mouthTarget) mouthTarget[k] = 0;
  }
  for (const k in mouthCur) {
    mouthCur[k] = THREE.MathUtils.damp(mouthCur[k], mouthTarget[k], CFG.exprRate, dt);
    setExpr(k, mouthCur[k]);
  }

  // 眉毛（VRMに専用表情がある場合のみ）
  if (browName === null) browName = findBrowExpr();
  if (browName) {
    const target = hasFace
      ? (b('browInnerUp') + (b('browOuterUpLeft') + b('browOuterUpRight')) / 2) / 2
      : 0;
    brow.v = THREE.MathUtils.damp(brow.v, target, CFG.exprRate, dt);
    setExpr(browName, brow.v);
  }

  // 視線（ブレンドシェイプから方向を推定）
  const gTX = hasFace
    ? ((b('eyeLookOutLeft') - b('eyeLookInLeft')) + (b('eyeLookInRight') - b('eyeLookOutRight'))) / 2
    : 0;
  const gTY = hasFace
    ? ((b('eyeLookUpLeft') + b('eyeLookUpRight')) - (b('eyeLookDownLeft') + b('eyeLookDownRight'))) / 2
    : 0;
  gaze.x = THREE.MathUtils.damp(gaze.x, gTX, 10, dt);
  gaze.y = THREE.MathUtils.damp(gaze.y, gTY, 10, dt);

  // 感情：手動指定を優先。autoのときは顔から簡易推定
  const emo = { neutral: 0, happy: 0, angry: 0, sad: 0, surprised: 0 };
  const ov = state.emoteOverride;
  if (ov !== 'auto') {
    emo[ov] = 1;
  } else if (hasFace) {
    emo.happy = clamp01(((b('mouthSmileLeft') + b('mouthSmileRight')) / 2 - 0.2) * 1.5);
    emo.angry = clamp01(((b('browDownLeft') + b('browDownRight')) / 2) * 1.2);
    emo.sad = clamp01(((b('mouthFrownLeft') + b('mouthFrownRight')) / 2) * 1.5);
    emo.surprised = clamp01(b('browInnerUp') * 0.8 + (b('eyeWideLeft') + b('eyeWideRight')) * 0.2);
    const sum = emo.happy + emo.angry + emo.sad + emo.surprised;
    emo.neutral = Math.max(0, 1 - sum);
  } else {
    emo.neutral = 1;
  }
  for (const k of EMOTES) {
    emoCur[k] = THREE.MathUtils.damp(emoCur[k], emo[k], CFG.exprRate, dt);
    setExpr(k, emoCur[k]);
  }
}
