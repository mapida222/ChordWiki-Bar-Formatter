// 上位4案の改良版（案25改・案24改・案23改・GPT改）。元の案は比較用にそのまま残す。
// w は製品画面の window。layout23〜25 は lab.html 側の関数。
(function () {
  const addStyle = (d, css) => {
    const s = d.createElement('style');
    s.textContent = css;
    d.head.append(s);
  };

  // 4案に共通の改良：記号一覧を③の中で開く、①を閉じたら曲名と行数、960pxの折れ
  function common(w) {
    const d = w.document;
    const q = (s) => d.querySelector(s);
    const bar = q('.lab-bar');
    const s3 = bar.closest('.ui');
    const top = s3.querySelector('.lab-top');

    let guideButton = q('.gpt-guide>summary') ? null : d.createElement('button');
    if (guideButton) {
      const guide = q('.correction-input-guide');
      const box = Object.assign(d.createElement('div'), { className: 'kai-guide', hidden: true });
      box.append(guide);
      s3.insertBefore(box, bar);
      Object.assign(guideButton, { type: 'button', className: 'kai-guide-button', textContent: '記号一覧 ▼' });
      guideButton.setAttribute('aria-expanded', 'false');
      guideButton.onclick = () => {
        box.hidden = !box.hidden;
        guideButton.textContent = box.hidden ? '記号一覧 ▼' : '記号一覧 ▲';
        guideButton.setAttribute('aria-expanded', String(!box.hidden));
        w.dispatchEvent(new w.Event('resize'));
      };
      (top.querySelector('.lab-group') || top).prepend(guideButton);
      d.querySelectorAll('.ui-bottom>.ui').forEach((el) => { if (!el.children.length) el.remove(); });
    }

    const input = q('.input-card');
    const s1 = input.closest('.ui');
    if (!s1.querySelector('.gpt-source-summary')) {
      const toggle = s1.querySelector('.ui-fixed');
      const source = q('#input-text');
      const summary = Object.assign(d.createElement('span'), { className: 'kai-summary' });
      toggle.after(summary);
      const sync = () => {
        const v = source.value;
        const title = v.match(/^\{title:\s*([^}\r\n]+)\}/mi)?.[1];
        summary.hidden = !input.classList.contains('ui-off');
        summary.textContent = v.trim() ? `${title || '入力済み'} ・ ${v.split(/\r?\n/).length}行` : '未入力';
      };
      source.addEventListener('input', sync);
      new w.MutationObserver(sync).observe(input, { attributes: true, attributeFilter: ['class'] });
      sync();
    }

    addStyle(d, `
      .app-header .header-actions button,.app-header .header-actions summary{white-space:nowrap!important}
      .kai-summary{font-size:13px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
      .kai-summary[hidden],.kai-guide[hidden]{display:none!important}
      .kai-guide .guide-quick-list{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px!important;max-height:none!important}
      .kai-guide .guide-item>summary{width:100%!important;justify-content:flex-start}
      .kai-guide .correction-input-guide{margin:0!important}
      .lab-bar{flex-wrap:wrap}
      @media (max-width:999px){
        .ui-settings>.ui-row{flex-wrap:wrap!important}
        .ui-settings #settings-panel{order:3;flex:1 1 100%!important}
        .ui-settings #settings-reset{margin-left:auto}
        .ui-settings .ui-row #settings-shell{grid-template-columns:repeat(3,minmax(0,1fr))!important}
      }
      @media (max-width:1100px){
        .lab-bar{column-gap:4px!important}
        .ui .lab-bar button{padding-left:8px!important;padding-right:8px!important;min-width:0!important;font-size:13px!important}
        .ui .lab-bar button.lab-refresh{width:auto!important;margin-right:0!important}
        .ui .lab-bar .ui-tabs button{min-width:84px!important}
        .lab-top{flex-wrap:wrap;row-gap:6px}
        .lab-top .preview-controls{gap:4px 6px;min-width:0}
      }
    `);
  }

  window.layoutKai = {
    // 案25改：案25＋共通の改良
    27(w) { layout25(w); common(w); },

    // 案24改：詳細設定の開閉を「② 設定」の下へ。4列の表の幅は案24のまま
    28(w) {
      layout24(w);
      const d = w.document;
      const advanced = d.querySelector('#settings-advanced');
      const section = d.querySelector('.ui-settings');
      const toggle = Object.assign(d.createElement('button'), { type: 'button', className: 'ui-fixed kai-toggle', onclick: () => { advanced.open = !advanced.open; } });
      const sync = () => {
        section.classList.toggle('lab-open', advanced.open);
        toggle.textContent = advanced.open ? '詳細設定 ▲' : '詳細設定 ▼';
        toggle.setAttribute('aria-expanded', String(advanced.open));
      };
      advanced.addEventListener('toggle', sync);
      sync();
      const h2 = section.querySelector('.ui-row h2');
      const stack = Object.assign(d.createElement('div'), { className: 'kai-stack' });
      h2.before(stack);
      stack.append(h2, toggle);
      addStyle(d, `
        .kai-stack{display:flex;flex-direction:column;gap:6px;align-self:flex-start;flex:none}
        .ui-settings #settings-advanced>summary{display:none!important}
        .ui-settings #settings-advanced:not([open]){display:none!important}
        .ui-settings #settings-shell{align-items:start}
        .ui-settings #settings-advanced-grid>:first-child{grid-column-start:1}
        @media (max-width:999px){.ui-settings #settings-advanced-grid>:first-child{grid-column-start:auto}}
      `);
      common(w);
    },

    // 案23改：軽い見た目はそのまま、段の区切りを左の色帯で示し、設定の行の詰まりをなくす
    29(w) {
      layout23(w);
      common(w);
      addStyle(w.document, `
        .workspace{gap:16px!important}
        .workspace>.ui:not(.lab-under){border:1px solid #cbd3df!important;border-left:6px solid #47698f!important;border-radius:8px!important;padding:8px 10px}
        .ui-row h2{font-size:17px!important}
        .ui-settings #settings-panel{border:0!important;box-shadow:none!important;background:none!important}
        .ui-settings #settings-panel::before,.ui-settings #settings-panel::after,.ui-settings #settings-shell::before,.ui-settings #settings-shell::after{display:none!important}
        .ui-settings #settings-shell{border:0!important;background:none!important;box-shadow:none!important}
      `);
      w.dispatchEvent(new w.Event('resize'));
    },

    // GPT改：見出しの重なりを直し、タブを「この行を更新」の横へ戻し、サポートを1行にする
    30(w) {
      window.layoutGPT(w);
      const d = w.document;
      const q = (s) => d.querySelector(s);
      const bar = q('.lab-bar');
      const tabs = bar.querySelector('.ui-tabs');
      const refresh = q('#correction-refresh-line');
      const history = bar.querySelector('.correction-history-actions');
      const exportBox = bar.querySelector('.gpt-export-actions');
      bar.replaceChildren(refresh, tabs, history, exportBox);
      const top = bar.closest('.ui').querySelector('.lab-top');
      (top.querySelector('.lab-group') || top).prepend(q('.gpt-guide>summary').parentElement);
      const guide = q('.gpt-guide');
      const panel = q('.gpt-guide>.correction-input-guide');
      const box = Object.assign(d.createElement('div'), { className: 'kai-guide', hidden: true });
      box.append(panel);
      bar.before(box);
      guide.addEventListener('toggle', () => { box.hidden = !guide.open; w.dispatchEvent(new w.Event('resize')); });
      common(w);
      addStyle(d, `
        .gpt-editor .lab-bar{flex-direction:row!important;flex-wrap:wrap;align-items:flex-end!important;gap:6px}
        .gpt-editor .lab-bar .ui-tabs{margin-left:0!important;align-self:flex-end}
        .gpt-editor .lab-bar button.lab-refresh{width:196px!important}
        .gpt-editor .lab-bar .gpt-export-actions{margin-left:auto;margin-bottom:6px}
        .gpt-editor-help{display:block!important}
        .gpt-editor-help .status-support-panel{display:block!important;padding:4px 9px!important}
        .gpt-editor-help .status-support-panel .auxiliary-panel-heading{display:none!important}
        .gpt-editor-help #status-detail{max-height:1.6em;overflow:auto}
        @media (max-width:1100px){.gpt-editor .lab-bar button.lab-refresh{width:auto!important}}
      `);
      w.dispatchEvent(new w.Event('resize'));
    },
  };
})();
