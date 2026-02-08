# Movie Editor

ブラウザベースの動画編集ソフトウェア。完全ローカル完結（クラウド不使用）で、基本的なカット編集から高度なエフェクト処理まで対応します。

## 主な機能

- **タイムライン編集** - 複数トラック（動画・音声・テキスト）のクリップ配置・移動・トリミング・分割
- **メディア管理** - 動画・音声・画像のインポートとライブラリ管理（MP4, WebM, MOV, MP3, WAV, PNG, JPG等）
- **エフェクト** - 色調整、フィルター、クロマキー、マスキング、PiP、ブレンドモード
- **トランジション** - クリップ間のフェード、ディゾルブなどの切り替え効果
- **テキスト・字幕** - フォント・サイズ・色・位置のカスタマイズ
- **オーディオ編集** - 音量調整、フェード、イコライザー、ノイズ除去、波形表示
- **キーフレームアニメーション** - 位置・スケール・透明度の時間変化
- **エクスポート** - 解像度（720p〜4K）、フォーマット（MP4, WebM）、ビットレート選択
- **プロジェクト管理** - 保存・読み込み・オートセーブ・履歴管理

## アーキテクチャ

```
ブラウザ (Next.js / React)  ──→  Go バックエンド (Gin)  ──→  FFmpeg
       :3000                 APIProxy        :8080
                             WebSocket
```

- **フロントエンド**: UI操作、プレビュー再生、タイムライン編集、状態管理
- **バックエンド**: FFmpegによる動画・音声処理、エンコード/デコード、エクスポート

## 必要要件

- [Go](https://go.dev/) 1.25+
- [Node.js](https://nodejs.org/) 18+
- [FFmpeg](https://ffmpeg.org/) (システムにインストール済みであること)

## セットアップ

### 1. リポジトリのクローン

```bash
git clone <repository-url>
cd movie-editer
```

### 2. バックエンドの起動

```bash
cd backend
go run main.go
```

サーバーが `http://localhost:8080` で起動します。

### 3. フロントエンドの起動

```bash
cd frontend
npm install
npm run dev
```

開発サーバーが `http://localhost:3000` で起動します。ブラウザでアクセスしてください。

## 技術スタック

### フロントエンド

| 技術 | 用途 |
|------|------|
| Next.js 16 (App Router) | フレームワーク |
| React 19 | UI |
| TypeScript | 型安全性 |
| Zustand + Immer | 状態管理 |
| Konva / React Konva | タイムラインCanvas描画 |
| Tailwind CSS 4 | スタイリング |
| Radix UI (shadcn/ui) | UIコンポーネント |
| Lucide React | アイコン |

### バックエンド

| 技術 | 用途 |
|------|------|
| Go 1.25 | 言語 |
| Gin | Webフレームワーク |
| Gorilla WebSocket | リアルタイム通信 |
| FFmpeg / FFprobe | 動画・音声処理 |
| JSON ファイルストレージ | データ永続化 |

## ディレクトリ構成

```
movie-editer/
├── CLAUDE.md                # 開発ガイド (AI向け)
├── 仕様書.md                # 詳細な機能仕様書
├── backend/
│   ├── main.go              # エントリーポイント
│   └── internal/
│       ├── config/          # 設定
│       ├── router/          # ルーティング
│       ├── middleware/      # CORS
│       ├── handler/         # HTTPハンドラー
│       ├── service/         # ビジネスロジック
│       ├── model/           # データモデル
│       └── ws/              # WebSocket管理
└── frontend/
    └── src/
        ├── app/             # ページ (App Router)
        ├── components/      # UIコンポーネント
        ├── stores/          # Zustandストア
        ├── hooks/           # カスタムフック
        ├── lib/             # APIクライアント・ユーティリティ
        └── types/           # 型定義
```

## 開発コマンド

```bash
# バックエンド
cd backend && go run main.go          # サーバー起動
cd backend && go build -o server main.go  # ビルド
cd backend && go test ./...           # テスト

# フロントエンド
cd frontend && npm run dev            # 開発サーバー起動
cd frontend && npm run build          # プロダクションビルド
cd frontend && npm run lint           # Lint実行
```

## 画面レイアウト

```
┌─────────────────────────────────────────────┐
│ メニューバー / ツールバー                      │
├──────────────┬──────────────────┬────────────┤
│              │                  │            │
│  メディア    │   プレビュー      │ プロパティ │
│  ライブラリ  │   ウィンドウ      │ パネル     │
│              │                  │            │
├──────────────┴──────────────────┴────────────┤
│                                              │
│          タイムライン                         │
│                                              │
└──────────────────────────────────────────────┘
```

## ライセンス

TBD
