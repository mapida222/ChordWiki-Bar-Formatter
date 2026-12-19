// ROW-042: GPT案2 (?v=31) — v33を基点に②の配置だけを改良する。
window.layoutGPT2 = function layoutGPT2(w) {
  window.layoutKai[29](w);
  // v33の共通修正・③・下部はそのまま使用。②だけ計測に依存しないグリッドに置き換える。
  window.labFixes(w, 31);
  const d = w.document;
  const section = d.querySelector('.ui-settings');
  if (section) layoutSettings(w, section);
  tidySection3(w);
  tidySupportRow(w);
  tidyHyphenSetting(w);
  const heading = d.createElement('style');
  heading.id = 'lab-heading-style';
  heading.textContent = `
    html body .ui .ui-row h2{white-space:nowrap!important;word-break:keep-all!important}
    html body .workspace>.ui:not(.lab-under){border-left-width:1px!important;border-left-color:#cbd3df!important}
  `;
  d.head.append(heading);
  w.dispatchEvent(new w.Event('resize'));
};

function layoutSettings(w, section) {
  const d = w.document;
  const row = section.querySelector(':scope > .ui-row');
  const title = row.querySelector('h2');
  const panel = section.querySelector('#settings-panel');
  const body = panel.querySelector('#settings-body');
  const basic = body.querySelector('#settings-grid');
  const advanced = body.querySelector('#settings-advanced');
  const extra = advanced.querySelector('#settings-advanced-grid');
  const reset = section.querySelector('#settings-reset');
  const toggle = Object.assign(d.createElement('button'), {
    type: 'button', className: 'gpt2-toggle', onclick: () => { advanced.open = !advanced.open; }
  });
  toggle.setAttribute('aria-controls', extra.id);
  const sync = () => {
    toggle.textContent = advanced.open ? '詳細設定▲' : '詳細設定▼';
    toggle.setAttribute('aria-expanded', String(advanced.open));
  };
  advanced.addEventListener('toggle', sync);
  sync();
  const head = Object.assign(d.createElement('div'), { className: 'gpt2-settings-head' });
  row.prepend(head);
  head.append(title, toggle);
  // 元のリセット・選択欄・説明ボタンは移動のみ。リセットは7番と同じ列の上段。
  body.append(reset);
  section.classList.add('gpt2-settings');

  // リセット等で製品側が項目を再生成しても、短い表示名と全文の説明を保つ。
  const names = {
    measureCapacity: '1小節の合計', hyphenUnit: 'コード直後',
    hyphenSpacing: '空白の区切り間隔', shortFractionPrepose: '端数の歌詞',
    longBeatLyricPlacement: '長い拍の歌詞', showContinuationChord: '無コード小節',
    singleCharacterHyphens: '1文字小節'
  };
  const shorten = () => {
    for (const label of body.querySelectorAll('.setting-core > label')) {
      const key = label.htmlFor.replace(/^setting-/, '');
      if (!names[key]) continue;
      const node = [...label.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
      if (node && node.textContent.trim() !== names[key]) {
        const full = w.CBFSettings?.definitions.find(x => x.key === key)?.label;
        label.title = full ? full + '：' + (label.title || '') : label.title;
        node.textContent = '\u00a0' + names[key];
      }
    }
  };
  shorten();
  const observer = new w.MutationObserver(shorten);
  [basic, extra].forEach(grid => observer.observe(grid, {childList:true}));

  const style = d.createElement('style');
  style.id = 'lab-gpt2-settings-style';
  style.textContent = `
    html body .workspace>.ui.gpt2-settings {
      --g2-bg:#fff;--g2-line:#e4e4e7;--g2-text:#18181b;--g2-hover:#f4f4f5;
      background:var(--g2-bg)!important;color:var(--g2-text)!important;
      border:1px solid var(--g2-line)!important;
    }
    html[data-theme="dark"] body .workspace>.ui.gpt2-settings {
      --g2-bg:var(--panel,#191c18);--g2-line:var(--line-strong,#62695c);
      --g2-text:var(--text,#eee);--g2-hover:var(--accent-soft,#343a31);
      border-color:var(--g2-line)!important;color-scheme:dark;
    }
    html body .gpt2-settings>.ui-row {
      display:grid!important;grid-template-columns:max-content minmax(0,1fr);
      column-gap:14px;align-items:start!important;
    }
    html body .gpt2-settings .gpt2-settings-head {
      display:flex;gap:8px;align-items:center;align-self:start;
    }
    html body .gpt2-settings .gpt2-settings-head h2 {
      margin:0!important;min-width:0!important;width:auto!important;line-height:36px!important;
      color:var(--g2-text)!important;
    }
    html body .gpt2-settings .gpt2-toggle {
      min-width:96px!important;width:96px!important;padding:0 6px!important;
      margin:0!important;align-self:start;
    }
    html body .gpt2-settings #settings-panel {
      grid-column:2!important;grid-row:1!important;min-width:0!important;width:100%!important;
      max-width:none!important;overflow:visible!important;contain:none!important;
    }
    html body .gpt2-settings #settings-shell {
      display:block!important;min-width:0!important;width:100%!important;overflow:visible!important;
    }
    html body .gpt2-settings #settings-body {
      display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;
      gap:8px 10px!important;align-items:start!important;min-width:0!important;width:100%!important;
      margin:0!important;padding:0!important;overflow:visible!important;box-sizing:border-box;
      height:auto!important;max-height:none!important;min-height:0!important;scrollbar-gutter:auto!important;
    }
    html body .gpt2-settings #settings-advanced>summary,
    html body .gpt2-settings #settings-advanced:not([open]) {display:none!important}
    html body .gpt2-settings #settings-grid,
    html body .gpt2-settings #settings-advanced[open],
    html body .gpt2-settings #settings-advanced-grid {display:contents!important}
    html body .gpt2-settings #settings-advanced[open]::details-content {display:contents}
    html body .gpt2-settings #settings-grid>.setting-field {grid-row:1!important}
    html body .gpt2-settings #settings-advanced-grid>.setting-field {grid-row:2!important}
    html body .gpt2-settings :is(#settings-grid,#settings-advanced-grid)>.setting-field:nth-child(1){grid-column:1!important}
    html body .gpt2-settings :is(#settings-grid,#settings-advanced-grid)>.setting-field:nth-child(2){grid-column:2!important}
    html body .gpt2-settings :is(#settings-grid,#settings-advanced-grid)>.setting-field:nth-child(3){grid-column:3!important}
    html body .gpt2-settings #settings-advanced-grid>.setting-field:nth-child(4){grid-column:4!important}
    html body .gpt2-settings #settings-reset {
      grid-column:4!important;grid-row:1!important;justify-self:start;align-self:start!important;
      margin:0!important;min-width:0!important;max-width:100%!important;width:auto!important;
      padding:0 8px!important;font-size:13px!important;
    }
    html body .gpt2-settings .setting-field {
      display:block!important;min-width:0!important;width:auto!important;height:auto!important;
      margin:0!important;padding:0!important;border:0!important;background:none!important;
    }
    html body .gpt2-settings .setting-core {
      display:grid!important;grid-template-columns:minmax(0,1fr) 20px!important;
      grid-template-rows:20px auto!important;gap:3px 2px!important;
      min-width:0!important;width:100%!important;align-items:center!important;
    }
    html body .gpt2-settings .setting-core>label {
      grid-column:1!important;grid-row:1!important;font-size:12px!important;
      min-width:0!important;width:auto!important;margin:0!important;color:var(--g2-text)!important;
      white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important;
    }
    html body .gpt2-settings .setting-number {min-width:0!important;margin-right:1px!important}
    html body .gpt2-settings .setting-core>:is(select,.setting-value-stepper) {
      grid-column:1/-1!important;grid-row:2!important;width:100%!important;min-width:0!important;
      max-width:none!important;margin:0!important;box-sizing:border-box;
    }
    html body .gpt2-settings .setting-value-stepper {
      display:block!important;width:100%!important;height:auto!important;overflow:visible!important;
      border:0!important;background:none!important;
    }
    html body .gpt2-settings .setting-core select {
      display:block!important;box-sizing:border-box;width:100%!important;min-width:0!important;
      max-width:none!important;height:36px!important;min-height:36px!important;
      padding:0 18px 0 7px!important;font-size:13px!important;text-align:left!important;
    }
    html body .gpt2-settings .setting-core>.setting-help {
      display:flex!important;place-items:center!important;grid-column:2!important;grid-row:1!important;
      width:20px!important;min-width:0!important;height:20px!important;margin:0!important;
    }
    html body .gpt2-settings .setting-help-button {
      width:20px!important;min-width:0!important;height:20px!important;min-height:20px!important;
      padding:0!important;border-radius:50%!important;font-size:12px!important;
    }
    html body .gpt2-settings :is(button,select) {
      background:var(--g2-bg)!important;color:var(--g2-text)!important;border-color:var(--g2-line)!important;
    }
    html body .gpt2-settings button:hover {background:var(--g2-hover)!important}
    @media(max-width:829px) {
      html body .gpt2-settings>.ui-row{column-gap:8px!important}
      html body .gpt2-settings .gpt2-settings-head{flex-direction:column;align-items:flex-start;gap:6px}
      html body .gpt2-settings .gpt2-toggle{min-width:88px!important;width:88px!important;font-size:12px!important}
      html body .gpt2-settings #settings-body{gap:8px 6px!important;grid-template-columns:1.05fr .95fr 1.1fr 1.15fr!important}
      html body .gpt2-settings .setting-core{grid-template-rows:26px auto!important}
      html body .gpt2-settings .setting-core>label{font-size:11px!important;line-height:1.15!important;white-space:normal!important;overflow-wrap:anywhere!important}
      html body .gpt2-settings .setting-core select{font-size:12px!important;padding:0 14px 0 4px!important}
      html body .gpt2-settings #settings-reset{font-size:12px!important;padding:0 5px!important}
      html body .gpt2-settings #settings-reset::before{width:13px!important;height:13px!important;margin-right:3px!important}
    }
  `;
  d.head.append(style);
}
