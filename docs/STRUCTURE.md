# フォルダの分け方

HTMLは公開アドレスを変えないため、ルートに置く。

| 場所 | 中身 |
|---|---|
| `js/entries/` | 各ページの入口。読み込む順番はここで決める |
| `js/core/` | 画面に依存しない変換・移調・保存（`parser/`、`renderer/` を含む） |
| `js/formatter/` | メイン画面の動き（旧表示と新表示の共通部分）。`layout-choice.js` が新旧を選ぶ |
| `js/new/` | 新表示だけの画面の組み立てと操作。入口は `index.js`、組み立ては `build.js` |
| `js/preview/` | 譜面プレビュー、リアルタイムエディター、小節チェック |
| `js/conversion/`、`js/chordtube/`、`js/musicxml/` | 変換ツールのページ |
| `css/` | 各ページのスタイル |
| `css/new/` | 新表示だけのスタイル。番号順に読み込み、後のファイルが前を上書きする（順番は `js/new/styles.js`） |

旧表示の画面は `index.html` と `css/style.css` そのもので、専用のフォルダはない。新表示は、この部品を `js/new/build.js` が並べ替えて作る。
