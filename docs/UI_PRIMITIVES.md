# 共通UI Primitive 契約

このファイルは、ChordWiki Bar Formatterの共通UI基盤PoCで定める最小契約です。
対象は現在のMusicXML画面ですが、依存関係を増やさず、他のHTML / CSS / ES Modules画面へ段階的に持ち出せる構造にします。

## 方針

- 既存のHTML、CSS、ES Modules構成を維持する。
- React、Tailwind CSS、shadcn/ui、Radix UIは前提にしない。
- 既存の`--panel`、`--line`、`--text`、`--muted`、`--accent`、`--focus`、`--sans`、`--mono`をテーマの契約として残す。
- Primitiveは見た目を作り直すためではなく、既存の値と操作を再利用するために使う。
- 画面固有の色、レイアウト、状態、変換処理は各画面のCSS / JavaScriptに残す。

## Button

基本クラスは`ui-button`です。既存クラスと同じ要素へ併記できます。

- `ui-button--default`: 標準操作
- `ui-button--primary`: 主要操作
- `ui-button--secondary`: 補助操作
- `ui-button--icon`: アイコン中心の小型操作
- `:disabled`: 操作不可
- `:focus-visible`: キーボード操作時のフォーカス表示

通常のButtonは`button`要素または、既存操作を壊さない範囲のリンク要素に適用します。
既存のサイズ、色、アイコン配置が画面固有の場合は、画面固有クラスを優先します。

## Card

Cardは次の構造を共有します。

```html
<article class="ui-card">
  <header class="ui-card__header">
    <h2 class="ui-card__section-title">見出し</h2>
  </header>
  <div class="ui-card__body">本文</div>
  <footer class="ui-card__footer">補助操作</footer>
</article>
```

既存画面では、既存のカードクラスを残したまま`data-ui-card`と構造クラスを併記できます。
そのため、移行途中に既存JavaScriptのセレクターやテストを一括変更しません。

## 既存クラスとの互換性

Primitive導入時に既存クラスを削除しません。

1. 既存クラスとPrimitiveクラスを併記する。
2. 既存のID、`aria-*`、イベント対象、DOM階層を維持する。
3. 外観が変わる場合はPrimitive側ではなく、まず既存画面の表示を優先する。
4. 画面固有の入力欄、エディター、警告、履歴、変換ロジックは対象外とする。

## 移行ルール

1. 既存の表示と操作を静的テストで固定する。
2. 1画面または1領域ずつ適用する。
3. light / dark、desktop / mobile、hover、focus-visible、disabledを確認する。
4. 共通化によってセレクターや状態管理が複雑になる場合は、移行を中止して既存実装を残す。
5. Input、Dialog、Tableなど影響範囲の大きいPrimitiveは、Button/Cardの再利用性を確認してから追加する。

## 現在の適用範囲

MusicXML画面のリセットButton、コピーButton、および3つのカードへ適用しています。
ファイル削除アイコン、折りたたみ見出し、移調、略記切替、変換結果エディターは画面固有UIとして残しています。

## P1-P2の再利用判定

Buttonはリセットとコピーの2箇所、CardはMusicXML画面の3箇所で同じ契約を検証できます。
この段階では、別画面へ見た目を広げるより、既存クラスを残したまま同じPrimitiveを併記できることを再利用の成立条件とします。

| Primitive | 判定 | 次の適用候補 | 見送る条件 |
| --- | --- | --- | --- |
| Button | P1適用可 | 既存の通常操作ボタン | 既存の専用サイズ・配置を壊す場合 |
| Card | P1適用可 | まとまりのある説明・結果枠 | エディターやリサイズ枠の責務を吸収する場合 |
| Input / Field | P2調査 | ファイル選択や設定項目の外枠 | 入力イベント、IME、localStorageの責務が混ざる場合 |
| Dialog | P2見送り | 現時点でMusicXML画面に該当なし | 既存の警告・ファイル選択を置き換える目的だけの場合 |
| Table | P2見送り | 現時点でMusicXML画面に該当なし | メトリクスを表へ変えて情報密度・レスポンシブ性が変わる場合 |
| Navigation | P2調査 | 既存の戻る・関連リンク | サイト共通の導線と画面固有リンクを混ぜる場合 |

Input / Fieldは、見た目の外枠だけを共通化し、`input`要素、ファイル処理、IME、保存キーは画面側に残すのが持ち出し条件です。
Dialog、Table、Navigationは対象画面に安全な移行先がないため、P2では実装せず「候補が現れたときに評価する」状態を維持します。

### 他システムへ持ち出せる部分

- `ui-primitives.css`のテーマ変数参照、spacing、radius、focus、elevation、typographyの別名。
- `ui-button`と`ui-card`の状態・構造クラス、および既存クラス併記の移行ルール。
- `docs/UI_PRIMITIVES.md`の契約と静的テストの考え方。

### コバッター依存として残す部分

- `converter-card`の色境界、カード開閉、MusicXMLのファイルドロップ、変換結果、移調、略記切替。
- `card-toggle`、`output-preview`、履歴・localStorage・変換ロジック。
- 画面固有の導線文言と、ChordWiki向けの操作順。
