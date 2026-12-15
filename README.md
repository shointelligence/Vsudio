# VRM Tracker Studio

Webカメラの顔認識でVRMモデルを動かす、ブラウザ完結型のトラッキングツールです。
カメラ映像と顔認識データは外部へ送信されず、すべてブラウザ内で処理されます。

## GitHub Pagesで公開する手順

1. GitHubで新しいリポジトリを作成する（例：`vrm-tracker-studio`）
2. このフォルダの中身（`index.html`、`css/`、`js/`、`LICENSES.md`、`.nojekyll`）をリポジトリのルートに置いてpushする
3. リポジトリの **Settings → Pages** を開く
4. **Build and deployment** の **Source** を `Deploy from a branch` にする
5. **Branch** を `main` / `(root)` にして **Save**
6. 数分後に `https://<ユーザー名>.github.io/<リポジトリ名>/` で公開される

```bash
cd vrm-tracker-studio
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<ユーザー名>/<リポジトリ名>.git
git push -u origin main
```

## 動作環境

- GitHub PagesはHTTPSで配信されるため、Webカメラが利用できます。
- 対応ブラウザ：最新版の Chrome / Edge / Firefox / Safari（WebGL2対応が必要です）。
- 初回は顔認識モデル（数MB）を読み込むため、カメラ開始まで数秒かかります。

## 操作

| 操作 | 内容 |
|---|---|
| `H` | 配信モード（UIを隠す）のON/OFF |
| `C` | 正面リセット |
| `1`〜`5` | 表情（通常・笑顔・怒り・悲しみ・驚き） |
| `0` | 表情を自動に戻す |

## 注意

- VRMモデルはリポジトリに含めていません。ご自身で用意したVRMを読み込んでください。
- VRMモデルの利用条件は、各モデルの制作者が定めたものに従ってください。
- ライブラリのライセンス表記は `LICENSES.md` と、アプリ内の「規約」ボタンにあります。
- 本ソフトは無保証（AS-IS）で提供されます。

## ライセンス

ソースコードは MIT License で提供されます。使用ライブラリのライセンスは `LICENSES.md` を参照してください。
