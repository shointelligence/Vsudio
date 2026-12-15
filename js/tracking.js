/*
 * VRM Tracker Studio - tracking.js
 * Copyright (c) 2026 Developer. MIT License.
 * Webカメラ制御と MediaPipe Face Landmarker（すべてブラウザ内で処理）。
 */
import * as THREE from 'three';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { MODEL_URL, WASM_BASE } from './config.js';
import { state, setStatus, toast } from './state.js';

const video = document.getElementById('cam');
const btnCam = document.getElementById('btnCam');
const btnLabel = document.getElementById('btnCamLabel');
const badge = document.getElementById('faceBadge');

let landmarker = null;
let stream = null;
let lastVideoTime = -1;
const rotMat = new THREE.Matrix4();
const euler = new THREE.Euler();

async function createLandmarker() {
  const fileset = await FilesetResolver.forVisionTasks(WASM_BASE);
  const base = {
    runningMode: 'VIDEO',
    numFaces: 1,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true
  };
  try {
    return await FaceLandmarker.createFromOptions(fileset, {
      ...base, baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' }
    });
  } catch (e) {
    console.warn('GPU初期化に失敗したためCPUで再試行します', e);
    return await FaceLandmarker.createFromOptions(fileset, {
      ...base, baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' }
    });
  }
}

function onResult(res) {
  const lm = res.faceLandmarks?.[0];
  if (!lm) return;
  const f = state.face;
  f.hasFace = true;
  f.lastSeen = performance.now();

  const m = res.facialTransformationMatrixes?.[0]?.data;
  if (m) {
    rotMat.fromArray(m);
    euler.setFromRotationMatrix(rotMat, 'YXZ');
    f.raw.yaw = euler.y;
    f.raw.pitch = euler.x;
    f.raw.roll = euler.z;
  }

  const cats = res.faceBlendshapes?.[0]?.categories;
  if (cats) {
    const bs = {};
    for (const c of cats) bs[c.categoryName] = c.score;
    f.bs = bs;
  }
}

function detectLoop() {
  if (!state.faceRunning) return;
  if (landmarker && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    try {
      onResult(landmarker.detectForVideo(video, performance.now()));
    } catch (e) {
      console.warn('detect error', e);
    }
  }
  // 400ms以上検出できなければ未検出扱い
  if (state.face.hasFace && performance.now() - state.face.lastSeen > 400) {
    state.face.hasFace = false;
  }
  badge.textContent = state.face.hasFace ? '顔検出中' : '顔未検出';
  badge.classList.toggle('ok', state.face.hasFace);
  requestAnimationFrame(detectLoop);
}

export function calibrate() {
  const r = state.face.raw;
  state.calib.yaw = r.yaw;
  state.calib.pitch = r.pitch;
  state.calib.roll = r.roll;
  toast('正面を基準（0度）にリセットしました');
}

export async function startCamera() {
  try {
    setStatus('カメラ起動中…');
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: 'user' },
      audio: false
    });
    video.srcObject = stream;
    await video.play();

    if (!landmarker) {
      setStatus('顔認識モデル読み込み中…');
      landmarker = await createLandmarker();
    }
    state.faceRunning = true;
    btnLabel.textContent = 'カメラ停止';
    btnCam.classList.add('danger');
    setStatus('顔を認識中');
    toast('トラッキング開始');
    detectLoop();
  } catch (e) {
    console.error(e);
    setStatus('カメラ起動失敗');
    toast('カメラを開始できませんでした：' + e.message, 4000);
  }
}

export function stopCamera() {
  state.faceRunning = false;
  stream?.getTracks().forEach(t => t.stop());
  stream = null;
  video.srcObject = null;
  state.face.hasFace = false;
  btnLabel.textContent = 'カメラ開始';
  btnCam.classList.remove('danger');
  setStatus('カメラ停止');
}

export function toggleCamera() {
  state.faceRunning ? stopCamera() : startCamera();
}
