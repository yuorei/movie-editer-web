# Movie Editor - CLAUDE.md

## 基本ルール
- 回答は日本語で行うこと。実行後はCLAUDE.md、README.mdのファイルを最新の状態に保つこと。

## プロジェクト概要
ブラウザベースの動画編集ソフトウェア。完全ローカル完結（クラウド不使用）。

## アーキテクチャ
- **フロントエンド**: `frontend/` - Next.js 16 (App Router) + React 19 + TypeScript
- **バックエンド**: `backend/` - Go 1.25 + Gin + FFmpeg
- **通信**: フロントエンドがNext.jsのrewritesで `/api/*` → `localhost:8080` にプロキシ、WebSocketも同様

## 技術スタック

### バックエンド (`backend/`)
- Go 1.25.1
- Gin 1.11.0 (Webフレームワーク)
- Gorilla WebSocket 1.5.3 (リアルタイム通信)
- FFmpeg / FFprobe (動画・音声処理)
- JSON ファイルベースのストレージ (`./storage/`)

### フロントエンド (`frontend/`)
- Next.js 16.1.6 + React 19.2.3
- TypeScript 5.x
- Zustand 5.0.11 + Immer (状態管理)
- Konva / React Konva (タイムラインCanvas描画)
- Tailwind CSS 4.x (スタイリング)
- Radix UI (UIコンポーネント)
- Lucide React (アイコン)

## ディレクトリ構成

```
movie-editer/
├── CLAUDE.md
├── README.md
├── 仕様書.md           # 詳細な機能仕様書
├── backend/
│   ├── main.go         # エントリーポイント (port 8080)
│   ├── go.mod / go.sum
│   ├── storage/        # データ保存先
│   └── internal/
│       ├── config/     # 設定 (ポート、ストレージパス)
│       ├── router/     # APIルーティング定義
│       ├── middleware/  # CORSミドルウェア
│       ├── handler/    # HTTPハンドラー (project, media, export, process, websocket)
│       ├── service/    # ビジネスロジック (project, media, ffmpeg, export, autosave, process, recent)
│       ├── model/      # データモデル (project, media, timeline, effect, transition, keyframe, text, export, process, autosave)
│       └── ws/         # WebSocket Hub/Client管理
└── frontend/
    ├── package.json
    ├── next.config.ts  # APIプロキシ設定
    ├── tsconfig.json   # パスエイリアス: @/* → ./src/*
    └── src/
        ├── app/        # Next.js App Router ページ
        │   ├── layout.tsx                  # ルートレイアウト
        │   ├── page.tsx                    # プロジェクト一覧
        │   └── editor/[projectId]/page.tsx # エディタ画面
        ├── components/
        │   ├── ui/              # 汎用UIコンポーネント (button, dialog, dropdown-menu, input, label, progress, select, slider)
        │   ├── layout/          # レイアウト (EditorLayout, MenuBar, ToolBar, ExportDialog)
        │   ├── project/         # プロジェクト管理 (ProjectList, ProjectCreateDialog, ProjectHistory, CrashRecoveryDialog)
        │   ├── media-library/   # メディアライブラリ (MediaLibrary, MediaUploader, MediaItem, UsedMediaList, MissingMediaAlert)
        │   ├── timeline/        # タイムライン (Timeline, TimelineCanvas, TimelineClip, TimeRuler, PlayHead, TrackHeader, ClipWaveform, TextClip, TransitionClip)
        │   ├── preview/         # プレビュー (再生ウィンドウ, 再生コントロール)
        │   ├── effects/         # エフェクト (エフェクト, トランジション, クロマキー, マスク, PiP, ブレンドモード)
        │   ├── audio/           # オーディオ (波形, 音量, フェード, イコライザー, ノイズ除去, 正規化)
        │   ├── text/            # テキストエディタ
        │   ├── keyframe/        # キーフレームアニメーション (KeyframeEditor, KeyframePoint)
        │   └── properties/      # プロパティパネル
        ├── stores/      # Zustand ストア (project, timeline, media, ui, clipboard, history, waveform)
        ├── hooks/       # カスタムフック (useAutosave, useKeyboardShortcuts, useWaveform)
        ├── lib/
        │   ├── api/     # APIクライアント (client, projects, media, export, process)
        │   ├── websocket.ts     # WebSocketクライアント
        │   ├── utils.ts         # ユーティリティ
        │   ├── interpolate.ts   # キーフレーム補間
        │   ├── effectPreview.ts # エフェクトプレビュー
        │   └── snap.ts          # スナップ機能
        └── types/       # 型定義 (project, media, timeline, api)
```

## 開発コマンド

### バックエンド
```bash
cd backend && go run main.go    # サーバー起動 (port 8080)
cd backend && go build -o server main.go  # ビルド
cd backend && go test ./...     # テスト実行
```

### フロントエンド
```bash
cd frontend && npm run dev      # 開発サーバー起動 (port 3000)
cd frontend && npm run build    # プロダクションビルド
cd frontend && npm run lint     # ESLint実行
```

## API概要
- `GET /api/health` - ヘルスチェック
- `GET/POST /api/projects` - プロジェクト一覧・作成
- `GET /api/projects/recent` - 最近のプロジェクト
- `GET/PUT/DELETE /api/projects/:id` - プロジェクト取得・更新・削除
- `POST /api/projects/:id/save` - プロジェクト保存
- `POST /api/projects/:id/autosave` - オートセーブ
- `GET /api/projects/:id/history` - オートセーブ履歴
- `POST /api/projects/:id/restore` - オートセーブ復元
- `POST /api/media/upload` - メディアアップロード
- `GET /api/media/validate` - メディア検証
- `GET/DELETE /api/media/:id` - メディア取得・削除
- `GET /api/media/:id/thumbnail` - サムネイル生成
- `GET /api/media/:id/file` - ファイル取得
- `GET /api/media/:id/waveform` - 波形データ
- `GET /api/media/:id/preview` - プレビュー取得
- `POST /api/process/*` - 動画・音声処理 (trim, effect, transition, chromakey, audio, text, equalizer, noise-removal, normalize, mask, pip)
- `POST /api/export` - エクスポート
- `GET /api/export/:id/download` - エクスポートダウンロード
- `GET /ws` - WebSocket (進捗通知)

## コーディング規約
- バックエンド: Goの標準的な規約に従う。パッケージは `internal/` 配下に配置
- フロントエンド: TypeScript strict mode。パスエイリアス `@/*` を使用。コンポーネントは機能別にディレクトリ分け
- UIコンポーネントはshadcn/ui パターン (Radix UI + Tailwind CSS)

## 注意事項
- メディアファイルはパス参照のみ保存（ファイル自体はコピーしない）
- オートセーブは最新3件をローテーション保持
- FFmpegがシステムにインストールされている必要がある
- 仕様の詳細は `仕様書.md` を参照
