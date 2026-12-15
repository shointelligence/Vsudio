/*
 * VRM Tracker Studio - scene.js
 * Copyright (c) 2026 Developer. MIT License.
 * Three.js のシーン、カメラ、ライト、背景、カメラワーク。
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BG, PRESETS } from './config.js';

export const canvas = document.getElementById('stage');

export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
camera.position.set(...PRESETS.bust.pos);

export const controls = new OrbitControls(camera, canvas);
controls.target.set(...PRESETS.bust.target);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 0.4;
controls.maxDistance = 8;

// プリセットへの移動用
const camGoal = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
const tween = { active: true };
controls.addEventListener('start', () => { tween.active = false; });

// ライト
scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.7);
keyLight.position.set(1, 2, 2);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0xbfd8ff, 0.8);
rimLight.position.set(-2, 1.5, -1.5);
scene.add(rimLight);

// 視線ターゲット（VRMのlookAtに使用）
export const lookTarget = new THREE.Object3D();
scene.add(lookTarget);

export function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

export function setBackground(mode) {
  const { color, alpha } = BG[mode];
  renderer.setClearColor(color, alpha);
  document.body.dataset.bg = mode;
  document.querySelectorAll('[data-bg-btn]').forEach(b =>
    b.classList.toggle('active', b.dataset.bgBtn === mode));
}

export function setPreset(key) {
  const p = PRESETS[key];
  if (!p) return;
  camGoal.pos.set(...p.pos);
  camGoal.target.set(...p.target);
  tween.active = true;
  document.querySelectorAll('[data-preset]').forEach(b =>
    b.classList.toggle('active', b.dataset.preset === key));
}

export function updateCamera(dt) {
  if (!tween.active) { controls.update(); return; }
  const a = 1 - Math.exp(-dt * 6);
  camera.position.lerp(camGoal.pos, a);
  controls.target.lerp(camGoal.target, a);
  if (camera.position.distanceTo(camGoal.pos) < 0.002) tween.active = false;
  controls.update();
}

// 初期設定
setBackground('green');
setPreset('bust');
