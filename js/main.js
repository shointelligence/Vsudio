/*
 * VRM Tracker Studio - main.js
 * Copyright (c) 2026 Developer. MIT License.
 * エントリーポイント。
 *  1. パネルのUIを先に初期化（CDNに依存しない）
 *  2. 3Dの描画ループを読み込んで開始（失敗時はステータスに表示）
 */
import { initUI } from './ui.js';
import { setStatus } from './state.js';

initUI();

async function startRenderLoop() {
  try {
    const THREE = await import('three');
    const { scene, camera, renderer, updateCamera } = await import('./scene.js');
    const { updateBody, updateFace } = await import('./animator.js');
    const { state } = await import('./state.js');

    const clock = new THREE.Clock();

    function frame() {
      requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      updateBody(dt, t);
      updateFace(dt);
      state.currentVRM?.update(dt);

      updateCamera(dt);
      renderer.render(scene, camera);
    }
    frame();

    setStatus('モデルを読み込んでください');
  } catch (e) {
    console.error(e);
    setStatus('3D表示を読み込めませんでした（ネットワーク接続を確認。詳細はF12のコンソール）');
  }
}

startRenderLoop();
