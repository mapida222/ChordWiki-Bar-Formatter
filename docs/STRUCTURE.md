# フォルダの分け方

HTMLは公開アドレスを変えないため、ルートに置く。

## ページ

| ページ | 中身 |
|---|---|
| `index.html` | 新表示（幅700px以上）。画面の配置はこのHTMLに書く |
| `old.html` | 旧表示とスマホ幅 |

`public/route.js` が、描く前に幅と保存した選択（全体の表示設定の「旧表示へ戻す／新表示へ戻す」）を見て、合うページへ移る。変換・保存の処理は両ページで共通なので、共通の部品（id）は両方のHTMLに必要（`tests/new-screen-page.test.js` で確認）。

## フォルダ

| 場所 | 中身 |
|---|---|
| `js/entries/` | 各ページの入口。読み込む順番はここで決める |
| `js/core/` | 画面に依存しない変換・移調・保存（`parser/`、`renderer/` を含む） |
| `js/formatter/` | メイン画面の動き（旧表示と新表示の共通部分）。`layout-choice.js` は表示の選択を保存する |
| `js/new/` | 新表示だけの操作。入口は `index.js` |
| `js/preview/` | 譜面プレビュー、リアルタイムエディター、小節チェック |
| `js/conversion/`、`js/chordtube/`、`js/musicxml/` | 変換ツールのページ |
| `css/` | 各ページのスタイル |
| `css/new/` | 新表示だけのスタイル。`index.html` が番号順に読み込み、後のファイルが前を上書きする |

新表示も `css/style.css` と `css/row-edit-a10.css` を土台にし、その上に `css/new/` を重ねる。
