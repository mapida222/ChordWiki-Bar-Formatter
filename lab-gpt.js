// ROW-042: GPT comparison layout. Only the lab iframe is modified.
window.layoutGPT = function layoutGPT(w) {
  layout25(w);
  const d = w.document;
  const q = (s) => d.querySelector(s);
  const ws = q('.workspace');
  const input = q('.input-card');
  const s1 = input.closest('.ui');
  const s2 = q('.ui-settings');
  const bar = q('.lab-bar');
  const s3 = bar.closest('.ui');
  const top = s3.querySelector('.lab-top');
  const guide = q('.correction-input-guide');
  const support = q('.status-support-panel');
  const help = q('.ui-help');
  const make = (tag, cls, ...children) => {
    const el = d.createElement(tag);
    el.className = cls;
    el.append(...children.filter(Boolean));
    return el;
  };
  ws.classList.add('gpt-layout');
  s1.classList.add('gpt-source');
  s3.classList.add('gpt-editor');
  s1.querySelector('h2').textContent = '① コード譜を入力';
  s2.querySelector('h2').textContent = '② リズム設定';
  // Keep the original controls and listeners. The compact source summary is
  // only shown when the existing collapse button hides the source.
  const toggle = s1.querySelector('.ui-fixed');
  const source = q('#input-text');
  const summary = make('span', 'gpt-source-summary');
  toggle.after(summary);
  toggle.setAttribute('aria-controls', 'input-shell');
  const syncSource = () => {
    const folded = input.classList.contains('ui-off');
    const value = source.value;
    const title = value.match(/^\{title:\s*([^}\r\n]+)\}/mi)?.[1];
    summary.hidden = !folded;
    summary.textContent = value.trim() ? (title || '入力済み') + ' ・ ' + value.split(/\r?\n/).length + '行' : '未入力';
    toggle.setAttribute('aria-expanded', String(!folded));
  };
  toggle.addEventListener('click', syncSource);
  source.addEventListener('input', syncSource);
  new w.MutationObserver(syncSource).observe(input, { attributes: true, attributeFilter: ['class'] });
  syncSource();

  const advanced = q('#settings-advanced');
  const advancedToggle = s2.querySelector('.ui-fixed');
  const syncAdvanced = () => {
    const label = advanced.open ? '詳細設定を閉じる ▲' : '詳細設定 ▼';
    if (advancedToggle.textContent !== label) advancedToggle.textContent = label;
  };
  advanced.addEventListener('toggle', syncAdvanced);
  syncAdvanced();

  // A short inline status, with the original live region intact, is visible
  // while editing. The original symbol guide is available without scrolling
  // down or leaving the row; all guide links and buttons remain intact.
  const guideDetails = make('details', 'gpt-guide');
  const guideSummary = make('summary', '', '行修正の記号一覧');
  guideDetails.append(guideSummary, guide);
  const guideWrapper = make('div', 'gpt-editor-help', support, guideDetails);
  s3.insertBefore(guideWrapper, bar);
  guideDetails.addEventListener('toggle', () => w.dispatchEvent(new w.Event('resize')));
  [guide, support].forEach((node) => {
    // layout25 wraps each panel in an empty section after it is moved.
    node.classList.add('gpt-aux');
  });
  help.querySelectorAll('.ui-bottom > .ui').forEach((el) => {
    if (!el.children.length) el.remove();
  });

  // Group editing and output actions; tabs stay immediately above the table.
  const refresh = q('#correction-refresh-line');
  const history = bar.querySelector('.correction-history-actions');
  const tabs = bar.querySelector('.ui-tabs');
  const pop = bar.querySelector('.lab-pop');
  const copyBefore = q('#copy-output');
  const copy = q('#copy-final-output');
  const commands = make('div', 'gpt-commands', make('div', 'gpt-edit-actions', refresh, history),
    make('div', 'gpt-export-actions', pop, copyBefore, copy));
  bar.replaceChildren(commands, tabs);
  refresh.title = '選択中の行を更新';
  copy.setAttribute('aria-label', '完成テキストをコピー');
  copy.title = '完成テキストをコピー';
  q('#correction-undo')?.setAttribute('aria-label', '元に戻す');
  q('#correction-redo')?.setAttribute('aria-label', 'やり直す');
  top.querySelector('h2').textContent = '③ リズムを直す';

  const style = d.createElement('style');
  style.id = 'gpt-layout-style';
  style.textContent = `
    .workspace.gpt-layout{gap:12px!important;--h-in:128px;--h-out:max(400px,calc(100vh - 235px))}
    .gpt-layout>.ui:not(.lab-under){border:1px solid var(--line)!important;border-radius:8px!important;padding:7px 10px;gap:6px}
    .gpt-layout>.lab-under{margin-top:-5px!important}
    .gpt-layout .ui-row h2{font-size:16px!important;min-width:10.5em;line-height:36px}
    .gpt-layout .ui-row{gap:6px}
    .gpt-layout .ui button.ui-fixed{min-width:150px!important}
    .gpt-source .editor-tools{flex-wrap:wrap!important;min-width:0;max-width:100%}
    .gpt-source-summary{font-size:13px;color:var(--muted);min-width:0;max-width:100%;overflow-wrap:anywhere}
    .gpt-source-summary[hidden]{display:none}
    .gpt-layout .ui-settings>.ui-row{display:flex;align-items:flex-start;flex-wrap:wrap!important}
    .gpt-layout .ui-settings #settings-panel{flex:1 1 400px!important}
    .gpt-layout .ui-settings #settings-shell{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px 14px!important}
    .gpt-layout .ui-settings .setting-core>label{white-space:normal;overflow-wrap:anywhere}
    .gpt-layout .ui-settings #settings-reset{margin-left:auto}
    .gpt-editor .lab-top{flex-wrap:wrap;gap:6px 12px}
    .gpt-editor .preview-controls{gap:6px 10px;min-width:0}
    .gpt-editor .lab-group{margin-left:auto!important}
    .gpt-editor-help{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:6px 10px;min-width:0}
    .gpt-editor-help:has(.gpt-guide[open]){grid-template-columns:minmax(0,1fr)}
    .gpt-editor-help .status-support-panel{border:0!important;box-shadow:none!important;background:var(--accent-soft)!important;border-radius:6px;display:flex!important;align-items:baseline;gap:8px;padding:6px 9px;min-width:0}
    .gpt-editor-help .status-support-panel .auxiliary-panel-heading{border:0;background:none;padding:0;flex:none}
    .gpt-editor-help .status-support-panel h3{font:600 12px system-ui,sans-serif;margin:0}
    .gpt-editor-help .status-support-panel h3 span{display:none}
    .gpt-editor-help #status-detail{padding:0!important;font-size:12px;line-height:1.5;min-width:0;overflow-wrap:anywhere}
    .gpt-guide{min-width:0;position:relative}
    .gpt-guide>summary{list-style:none}
    .gpt-guide>summary::after{content:' ▾';margin-left:6px}
    .gpt-guide[open]>summary::after{content:' ▴'}
    .gpt-guide[open]>.correction-input-guide{margin-top:6px!important}
    .gpt-guide .guide-quick-list{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(235px,100%),1fr));gap:4px!important;max-height:none!important}
    .gpt-guide .guide-item>summary{width:100%!important;justify-content:flex-start;white-space:normal;height:auto!important;padding:6px 8px!important}
    .gpt-editor .lab-bar{display:flex;flex-direction:column;align-items:stretch;gap:6px;margin-bottom:-6px;z-index:40}
    .gpt-editor .lab-bar>*{margin-bottom:0}
    .gpt-commands,.gpt-edit-actions,.gpt-export-actions{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-width:0}
    .gpt-export-actions{margin-left:auto;justify-content:flex-end}
    .gpt-editor button.lab-refresh{width:auto!important;margin-right:0;min-width:0!important}
    .gpt-editor button.lab-pop{min-width:0!important;margin-left:0!important}
    .gpt-editor .lab-bar .ui-tabs{align-self:flex-start;margin-left:196px}
    .gpt-editor .lab-bar .ui-tabs button{height:38px!important;min-height:38px!important;min-width:130px!important;font-size:14px!important;border-radius:6px 6px 0 0!important}
    .gpt-layout .ui-bottom{grid-template-columns:minmax(0,1fr)}
    .gpt-layout .ui-help .community-panel{max-width:none!important}
    .gpt-layout .lab-body{border-bottom-color:var(--line)!important}
    :root[data-theme=dark] .gpt-layout{--ui-line:var(--line);--ui-ink:var(--text);--ui-sub:var(--muted);--ui-soft:#272c26}
    :root[data-theme=dark] .gpt-layout .ui,:root[data-theme=dark] .gpt-layout .lab-score-panel,:root[data-theme=dark] .gpt-layout .lab-rows{background:var(--panel)!important}
    :root[data-theme=dark] .gpt-layout .ui button,:root[data-theme=dark] .gpt-layout .ui summary,:root[data-theme=dark] .gpt-layout .ui select,:root[data-theme=dark] .gpt-layout .ui a.realtime-editor-open{background:var(--panel)!important;color:var(--text)!important}
    :root[data-theme=dark] .gpt-layout .ui button.ui-primary{background:var(--text)!important;color:var(--bg)!important}
    :root[data-theme=dark] .gpt-layout .ui-tabs button[aria-pressed=true]{background:var(--ui-soft)!important}
    :root[data-theme=dark] .gpt-layout .lab-body.lab-current{background:var(--accent-soft)!important}
    @media(max-width:1250px){
      .gpt-layout .ui-settings #settings-panel{flex-basis:100%!important;order:2}
      .gpt-layout .ui-settings #settings-shell{grid-template-columns:repeat(4,minmax(0,1fr))}
    }
    @media(max-width:999px){
      .gpt-layout .ui-settings #settings-shell{grid-template-columns:repeat(2,minmax(0,1fr))}
      .gpt-editor .lab-group{margin-left:0!important}
      .gpt-editor .preview-controls{flex:1 1 100%}
      .gpt-export-actions{margin-left:0;justify-content:flex-start}
      .gpt-editor-help{grid-template-columns:minmax(0,1fr)}
      .gpt-guide>summary{max-width:100%}
      .gpt-source .editor-tools{margin-left:0!important}
    }
    @media(max-width:800px){
      .gpt-editor .lab-bar .ui-tabs{margin-left:0}
      .gpt-editor-help .status-support-panel{flex-wrap:wrap}
      .gpt-layout .ui-settings #settings-reset{margin-left:0}
      .gpt-layout .ui-row h2{min-width:0}
      .gpt-layout .lab-score-panel{right:auto;left:0;max-width:calc(100vw - 40px)}
    }
  `;
  d.head.append(style);
  w.dispatchEvent(new w.Event('resize'));
};
