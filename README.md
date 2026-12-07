# 食事パターン＆振り返りメモ（Pixel 9a / PWA最適化版）

Google Pixel 9a（CSS幅 `412×924px` / 20:9）での片手操作・タップしやすさを最優先にした食事記録・実測体重管理・振り返りWebアプリです。
外部サーバーやログイン不要で、データはすべて端末ブラウザの `localStorage` に自動保存されます。

## ファイル構成（今後の追加修正ガイド）

ビルドツール不要の静的Webアプリ（HTML / CSS / JavaScript）として保存してあります。

- `index.html` : 画面構造（今日の記録 / 振り返り / パターン管理 / 各種ボトムシート）
- `styles.css` : モバイル最適化CSS（Pixel 9aの412px幅向けチューニング含む）
- `data.js` : 初期4パターン・活動レベル係数・定数定義（初期献立を変える場合はここを編集）
- `joyfull-data.js` : ジョイフル公式栄養成分メニュー一覧（2026年12月版）
- `ringerhut-data.js` : リンガーハット公式栄養成分メニュー一覧（2026年12月3日版）
- `app.js` : 状態管理・BMR/TDEE計算・SVG推移グラフ・`localStorage` 保存ロジック
- `manifest.json` / `sw.js` / `icon-192.png` / `icon-512.png` : Android Chrome ホーム画面追加（PWA・オフライン動作）対応
- `vercel.json` : Vercel 公開時のキャッシュ・MIMEヘッダー設定

---

## Vercel での公開＆Pixel 9a での使い方（おすすめ）

スマホで毎日使う場合、**Vercel（無料プラン）に公開し、Pixel 9a の Chrome から「ホーム画面に追加」してアプリ化**するのが最も快適です。
修正後もデプロイし直すだけで Pixel 9a 側が自動更新され、`localStorage` の記録データもそのまま保持されます。

### 方法A：GitHub 連携で自動更新できるようにする（追加修正向け）
1. このフォルダを GitHub のリポジトリにプッシュします（プライベートリポジトリでも可）。
2. [Vercel](https://vercel.com/) にログインし、「Add New... → Project」からそのリポジトリを選択します。
3. **Framework Preset は `Other`（Build Command なし / Output Directory `.`）** のまま「Deploy」を押します。
4. 発行された `https://〜.vercel.app` を Pixel 9a の Chrome で開き、右上メニュー `⋮` → **「ホーム画面に追加（アプリをインストール）」** をタップします。

### 方法B：Vercel CLI ですぐ公開する
Node.js 環境がある場合は、このフォルダ内で以下を実行するだけです：
```bash
npx vercel --prod
```

---

## ローカルで編集・確認する場合
```bash
python -m http.server 8765
```
を実行し、ブラウザで `http://localhost:8765/index.html` を開きます。
（※ `localStorage` バックアップのため、環境移行前には「パターン管理」タブの「JSONエクスポート」のご利用をおすすめします。）
