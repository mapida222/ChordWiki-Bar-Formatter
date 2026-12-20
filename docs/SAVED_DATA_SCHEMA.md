# 保存データschema契約

リアルタイム編集の履歴は `chordWikiBarFormatter.editorHistory.v1.<id>` に1版ずつ保存する。曲ごとの最新100件を超えた版は退避欄から復元できる。下書きは既存の committedWindowDraft.v1 を使い、任意の unnamedSong（無題曲の識別子）と historyDueAt（履歴記録予定時刻）を保持する。

この文書は、ChordWiki Bar Formatterの保存形式ごとの所有範囲と互換性を固定する。保存形式は用途別に分かれており、ひとつのschemaへ統合しない。

## 共通原則

- 保存データの読み込みでは、欠落・不正値を既定値または空値へ正規化する。既存データを読めない変更は、明示的な移行なしに行わない。
- `sourceLineIds`が行の同一性、`outputOverrides`が変換後の手動上書き、`rowAdoptionModes`が行の採用状態を所有する。行番号は保存上の永続キーにしない。
- `manualOutputLines`は`outputOverrides`から導出される実行時状態であり、独立した保存schemaの所有者ではない。
- `convertedOutput`と`finalOutput`は変換・表示の実行時結果であり、履歴・JSONへ直接保存する正本ではない。復元時に入力・行修正・設定から再生成する。
- `committedOutputText`は「確定譜面」の保存値で、変換後結果とは別のユーザー編集可能な成果物である。

## 保存形式一覧

| 形式 | 保存先 | 所有する状態 | 保存しない状態 | version | 読み込み・互換性 |
|---|---|---|---|---|---|
| 設定プロファイル | `localStorage` の `chordWikiBarFormatter.settingsProfiles.v1`、`settingsProfile.v1` | 変換設定、プロファイル名、選択中プロファイル | 入力・行修正・出力・履歴 | キー名のみ`v1`。payloadにschemaVersionなし | `CBFSettings.load()`が既定値と保存値を合成。不正JSONは既定値。旧`settings.v1`を4/4設定へ移行的にfallback |
| 作業中の個別状態 | `localStorage` の`inputText.v1`、`correctionText.v1`、`sourceLineIds.v1`、`rowAdoptionModes.v1`、`outputOverrides.v1`、`committedOutput.v1` | 現在の入力、行修正、行ID、採用状態、手動上書き、確定譜面 | 履歴一覧、変換器内部の`convertedOutput`／`finalOutput` | キー名のversion。集合schemaVersionなし | JSON配列・オブジェクトを読み込み、ID・overrideをsanitize。行IDは不足時に生成。旧行修正syntaxはversionなしの`correctionSyntaxVersion=2`で移行 |
| 表示・環境設定 | `localStorage` のtheme、font、fontSize、layout、displayPanel、`settingsExamplesOpen`、preview各キー等 | テーマ、フォント、枠サイズ、表示開閉、設定の説明・使用例の開閉、移調・表記・表示オプション | 入力・履歴・手動上書き | 各キー名の`v1`～`v4` | 欠落時はUI既定値。不正な移調・表記・layoutは範囲／許可値へfallback。変換結果の正本ではない |
| 履歴snapshot | `localStorage` の`chordWikiBarFormatter.history.v1`（配列） | 履歴表示用の入力・変換後本文、行修正、行ID、採用状態、override、変換設定、確定譜面、signature | テーマ、フォント、文字サイズ、スクロール同期、色付け・太字・追加背景など現在の表示環境 | キー名のみ`v1`。entry payloadにschemaVersionなし | `js/history.js`が7日で整理。保存容量が足りないときは古いentryから1件ずつ削って保存し、削った件数をその場で通知する（最新の1件も入らないときは保存失敗として通知し、保存済みの内容は変えない。#120）。不足する`historyText`を持つ旧／テストentryは作業状態signatureへfallback。復元は`restoreSnapshot()`で作業状態を正規化・再変換し、表示環境は現在値を維持 |
| クラッシュ復元 | `localStorage` の`chordWikiBarFormatter.crashRecovery.v1`（単一entry） | 入力、確定譜面、行修正、行ID、採用状態、override、設定、保存時刻、signature | 履歴専用の`historyText`／初回出力、表示レイアウト | キー名のみ`v1` | `shouldRestoreCrash()`で現在状態の更新時刻とsignatureを比較。読み込み後に復元し、処理済みデータを削除 |
| 壊れたデータの退避 | `localStorage` の `chordWikiBarFormatter.quarantine.v1.<id>`（1件ずつ独立） | `source`（元のキー）、`savedAt`、`raw`（読めなかった原文、または使えなかった履歴項目のJSON） | 一覧・復元の対象 | キー名のみ`v1` | `js/history.js`が、通常履歴の読めない内容・`null`・日時の無い／不正な項目と、壊れた復旧データ（日時・本文・行修正・signature・設定のどれかが欠けるか型が違う、または本文が空のもの）を、上書きする前にここへ移す。退避できないときは元のデータを書き換えない。「使用履歴をすべて削除」は通常履歴から退避した分も消す。自動では復元しない。使用履歴画面の「読めなかった保存データ」に件数と使用量を常に表示し、本文が取り出せるもの（日時の壊れたリアルタイム編集の版を含む。元の版はそのまま）は今の日時の新しい使用履歴・新しい版として追加できる（作業中の本文・確定譜面・復旧データ・退避データは変えない。同じsignatureの正常な履歴があれば追加しない）。退避した瞬間に1回だけ通知する。削除は1件ずつ手動のみ（#118） |
| JSONバックアップ | ダウンロードファイル。`format: chordwiki-bar-formatter-backup` | 入力、行修正、行ID、採用状態、override、確定譜面、履歴／初期／理想出力、設定、名称、export日時 | localStorageの履歴一覧、クラッシュentry、表示レイアウト、別窓表示状態 | payloadの`version: 1`（`js/backup-data.js`） | `format`と`version`を厳格検証。欠落する任意テキストは空値、配列／objectは空値へfallback。version変更時は明示的な移行を追加する |
| 確定プレビュー別窓 | `scoreWindow.v1`、`committedWindowDraft.v1`、`committedOutput.v1`、`committedWindowDisplay.v1`、BroadcastChannel | 別窓へ渡す確定本文、別窓で直接編集したdraft、表示設定、移調、比較レイアウト | 入力・行修正・sourceLineIds・override・履歴 | キー名と表示payload内の`layoutPreferenceVersion`／`checkboxDefaultsVersion` | draftは本文と`updatedAt`。表示設定は欠落時に既定値、移調とサイズは範囲内へclamp。別窓本文は確定譜面としてのみ親画面へ同期 |

`chordWikiBarFormatter.screenDesign.v1` は PC幅（700px以上）の画面の選択（`old`＝旧表示、未保存・その他は新表示）を持つ表示設定。履歴・クラッシュ復元・JSONバックアップには含めず、「レイアウトと表示を初期化」でも変えない。

`chordWikiBarFormatter.screenDesignSize.v1` は新表示の枠の大きさ（`input`・`output` の高さと左右の余白 `side`、px）を持つ表示設定。履歴・クラッシュ復元・JSONバックアップには含めず、「レイアウトと表示を初期化」とつまみのダブルクリックで消す。

## 重要状態の所有関係

`settingsExamplesOpen.v1` は未保存の場合に説明・使用例を閉じて開始する。保存済みの `true` / `false` はそのまま復元し、レイアウト初期化時は `false` に戻す。キーと保存形式は変更しない。

リアルタイムエディターは `sessionStorage` の `committedWindowDraft.v1` にタブ個別の下書き（`text`、`updatedAt`、`transpose`、`transposeApplied`、`appliedTranspose`、`unnamedSong`、`historyDueAt`、任意の `view: {selectionStart, selectionEnd, scrollTop, scrollLeft}`）を保存し、再読み込み・休止からの復元では共有状態より優先する。空文字の下書きも有効。非表示・ページ離脱時はタブ個別の本文と表示位置を保存するとともに未保存の共有下書きを確定し、新しい共有下書きは古い予約保存で上書きせず、復帰時は行番号・色付けを再描画してから選択・表示位置を戻す。`view` のない旧タブ下書きは先頭位置を既定値にし、本文の末尾へカーソルを置いたままにしない。タブ個別の保存がない新規タブは、従来の `localStorage` 下書きと明示的な取り込みを使う。共有下書きは既存の `text`・`updatedAt`・`unnamedSong`・`historyDueAt` を保持し、曲別履歴の予約をタブ個別の下書きにも引き継ぐ。キーのversionは変更しない。保存・読み込みの失敗時も編集中の本文は保持する。

開いているリアルタイムエディターは `storage` / BroadcastChannel の本文変更で置き換えない。本文の親画面への反映は opener へのメッセージで行い、`baseText` と親画面の現在の確定本文が一致する場合だけ採用する。古いタブや旧形式メッセージは親画面へ適用しない。タブを閉じた後の新規起動は共有の最終下書きを使い、曲別の永続アーカイブにはしない。

| 状態 | 現在状態 | 履歴／クラッシュ | JSON | 確定プレビュー | 復元時の扱い |
|---|---|---|---|---|---|
| `sourceLineIds` | 保存 | 保存 | 保存 | 保存しない | 入力行数に合わせてnormalizeし、行対応の基準にする |
| `rowAdoptionModes` | 保存 | 保存 | 保存 | 保存しない | 許可値以外を空へ正規化し、行IDと同じ順序で復元 |
| `outputOverrides` | 保存 | 保存 | 保存 | 保存しない | `sourceLineIds`にないIDを捨て、再変換後に手動上書きを再適用 |
| `manualOutputLines` | `outputOverrides`から導出 | snapshotから導出 | snapshotから導出 | 別窓draftとは別物 | 独立保存せず、overrideの対象行から再構築 |
| `convertedOutput` | 実行時 | 原則保存しない | 保存しない | 渡さない | 入力・設定・行修正から再生成 |
| `finalOutput` | 実行時 | `historyText`／出力本文として保存 | `historyText`等として保存 | プレビュー表示の入力 | 復元後に再生成し、履歴表示と比較 |
| `committedOutputText` | 保存 | 保存 | 保存 | 同じ正本を同期 | 復元時に確定譜面欄へ設定 |
| 設定値 | profile＋表示個別キー | snapshot.settings | `state.settings` | 表示設定は別windowキー | converter設定と表示設定をそれぞれ許可値へ正規化 |

## 状態を追加・変更するときの更新箇所

1. 正本となる実行時状態と、上表のどの保存形式が所有するかを決める。
2. `collectSnapshot()`／`restoreSnapshot()`、該当する`js/history.js`または`js/backup-data.js`を確認する。
3. 個別localStorageキーを追加する場合は、初期読み込み・変更時保存・fallback／migrationを同時に確認する。
4. `sourceLineIds`、`rowAdoptionModes`、`outputOverrides`に関係する場合は、`js/output-overrides.js`の整合条件と履歴・JSON復元テストを確認する。
5. JSONの項目を変更する場合は`js/backup-data.js`の`VERSION`、validate、旧version移行方針を確認する。既存versionを黙って意味変更しない。
6. `committedOutputText`または別窓表示を変更する場合は、親画面、`js/committed-preview-window.js`、履歴／JSONの同期範囲を確認する。

## 関連テスト

- 設定・profile：`tests/settings.test.js`
- 履歴signature・保存・復元：`tests/history.test.js`、`tests/history-restore.test.js`、`tests/history-files.test.js`
- 行ID・override・状態遷移：`tests/output-overrides.test.js`、`tests/output-state-transitions.test.js`、`tests/row-adoption-modes.test.js`
- 確定プレビュー別窓：`tests/committed-preview-window.test.js`、`tests/committed-resize.test.js`
- 全体契約：`npm run verify`

## 統合変換ツール検証版（PROJECT-022）

- MusicXMLの表示設定は既存 localStorage の chordWikiBarFormatter.conversionLayout.v1 が所有する。JSONは ratio（0.2〜0.8、既定0.5）、layout（side/stack/output、既定side）、wrap（boolean、既定false）。不正JSON・型・許可外値は既定値へ戻す。本文を含めない。
- PROJECT-022のChordTube表示は chordWikiBarFormatter.chordtubeLayout.v1 が所有する。showSource（boolean、初回false）、orientation（side/stack、初回side）、wrap（boolean、初回true）、ratio（0.2〜0.8、初回0.5）。新しいキーがない場合は旧共通キーの有効な指定だけを移行し、旧キーは変更しない。表示設定だけであり、本文や原本を保存しない。既存バックアップ・履歴の形式とversionは変更しない。音価倍率は実行時だけの状態で、新しい取得データを読むと等倍へ戻る。
- ChordTubeの設定は chordWikiBarFormatter.chordtubeSettings.v1、入力URLは chordWikiBarFormatter.chordtubeUrl.v1。precision/per は許可された数値・文字列のみ、チェックはbooleanのみを復元する。サンプルデータ・出力・手動編集はタブ切替の間、DOMと実行時状態が保持する。再読込で本文を復元する仕様は追加していない。
- MusicXMLの既存 musicxmlConverter.lastResult.v1 に原文 sourceText を任意フィールドとして追加する。既存resultの構造とversionは維持する。原文なし・不正型の旧データは空文字に正規化し、左欄に原文がないことを明示する。容量超過時は原文を除いた従来形式で保存を再試行する。
- 共通テーマは既存 chordWikiBarFormatter.theme.v1 を使用。エディター/Formatterへの引き継ぎは既存 musicxmlHandoff.v1 契約（target/text/transpose/resetTranspose/createdAt）を継続使用する。
- 関連検証: tests/conversion-tools.test.mjs、tests/chordtube-api.test.mjs、tests/musicxml-handoff.test.js。

- ローカルURL取得の回数は .chordtube-quota.json の {date,used,lastFetchAt} が所有する。dateは日本時間の日付。複数サーバー間は .lock と毎回の再読み込みで予約を直列化する。記録に失敗・破損がある場合はURL取得を停止する。HTML解析は台帳を使わない。
