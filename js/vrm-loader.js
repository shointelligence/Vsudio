/*
 * VRM Tracker Studio - vrm-loader.js
 * Copyright (c) 2026 Developer. MIT License.
 * VRM / GLB の読み込み。VRM 0.x / 1.0 を判別して向きを補正します。
 */
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { scene, lookTarget } from './scene.js';
import { CFG } from './config.js';
import { state, setStatus, toast } from './state.js';
import { resetAnimatorState } from './animator.js';

const loader = new GLTFLoader();
loader.register(parser => new VRMLoaderPlugin(parser));

// Tポーズを解除して腕を下ろす
export function applyRestPose(vrm) {
  const hb = n => vrm.humanoid.getNormalizedBoneNode(n);
  const lUp = hb('leftUpperArm');
  const rUp = hb('rightUpperArm');
  if (lUp) lUp.rotation.z = -CFG.armAngle;
  if (rUp) rUp.rotation.z =  CFG.armAngle;
}

export function reapplyRestPose() {
  if (state.currentVRM) applyRestPose(state.currentVRM);
  toast('腕の姿勢を再適用しました');
}

async function loadVRM(url, name) {
  setStatus('モデル読み込み中…');
  const gltf = await loader.loadAsync(url);
  const vrm = gltf.userData.vrm;
  if (!vrm) throw new Error('VRMとして解析できませんでした');

  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  gltf.scene.traverse(o => { o.frustumCulled = false; });

  // VRM 0.x は向きが180度反転しているため補正する
  const is0x = String(vrm.meta?.metaVersion ?? '') === '0';
  if (is0x) VRMUtils.rotateVRM0(vrm);

  if (state.currentVRM) {
    scene.remove(state.currentVRM.scene);
    VRMUtils.deepDispose(state.currentVRM.scene);
  }

  state.currentVRM = vrm;
  scene.add(vrm.scene);
  if (vrm.lookAt) vrm.lookAt.target = lookTarget;
  applyRestPose(vrm);
  resetAnimatorState();   // 前のモデルの表情設定を引き継がない

  document.getElementById('modelName').textContent =
    `${name}（VRM ${is0x ? '0.x' : '1.0'}）`;
  setStatus(`読込完了：${name}`);
  setTimeout(() => setStatus(state.faceRunning ? '顔を認識中' : '準備完了'), 1800);
}

export async function loadFile(file) {
  const lower = file.name.toLowerCase();
  if (!lower.endsWith('.vrm') && !lower.endsWith('.glb')) {
    toast('VRM または GLB ファイルを選んでください');
    return;
  }
  const url = URL.createObjectURL(file);
  try {
    await loadVRM(url, file.name);
    toast('モデルを読み込みました');
  } catch (e) {
    console.error(e);
    toast('読み込みに失敗しました：' + e.message, 3500);
    setStatus('読み込み失敗');
  } finally {
    URL.revokeObjectURL(url);
  }
}
