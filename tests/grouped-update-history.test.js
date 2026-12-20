const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const root=path.join(__dirname,'..');const html=fs.readFileSync(path.join(root,'index.html'),'utf8');const historyMarkup=html.slice(html.indexOf('class="header-notice-history"'),html.indexOf('id="header-notice-status"'));assert.equal((historyMarkup.match(/class="header-notice-entry"/g)||[]).length,23,'retain the 23 published historical entries');assert.equal((historyMarkup.match(/class="header-notice-group"/g)||[]).length,12);assert.equal((historyMarkup.match(/datetime="2026-11-24"/g)||[]).length,1);assert.match(historyMarkup,/新規譜面の貼り付け時に移調設定をリセットするように変更/);assert.match(historyMarkup,/英単語の途中にハイフンや小節線が挿入される問題を修正/);const menu=html.slice(html.indexOf('id="conversion-menu"'),html.indexOf('id="header-realtime-editor"'));assert(menu.indexOf('tab=chordtube')<menu.indexOf('tab=musicxml'),'ChordTube must be first in the conversion dropdown');

{
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(root, 'js', 'formatter', 'update-history.js'), 'utf8');
  const dates = ['2026-11-24', '2026-11-24', '2026-11-24', '2026-09-30', '2026-09-22', '2026-09-20', '2026-09-20', '2026-09-19', '2026-09-19', '2026-09-19', '2026-09-19', '2026-09-07'];
  const entries = dates.map(() => ({ hidden: false }));
  const groups = [
    { date: '2026-11-24', entries: entries.slice(0, 3) },
    { date: '2026-09-30', entries: entries.slice(3, 4) },
    { date: '2026-09-22', entries: entries.slice(4, 5) },
    { date: '2026-09-20', entries: entries.slice(5, 7) },
    { date: '2026-09-19', entries: entries.slice(7, 11) },
    { date: '2026-09-07', entries: entries.slice(11) },
  ].map(group => ({ ...group, hidden: false, querySelectorAll: () => group.entries }));
  const handlers = {};
  const frames = [];
  let height = 0;
  let barBottom = 200;
  let parentTop = 100;
  const details = { open: false, querySelector: () => ({ getBoundingClientRect: () => ({ bottom: barBottom }) }), addEventListener(type, callback) { handlers[type] = callback; } };
  const history = {
    scrollTop: 0, get clientHeight() { return height; },
    style: {}, get offsetParent() { return height ? { getBoundingClientRect: () => ({ top: parentTop }) } : null; },
    get scrollHeight() { return entries.filter(entry => !entry.hidden).length * 50; },
    querySelectorAll: selector => selector === '.header-notice-entry' ? entries : groups, closest: () => details,
    addEventListener(type, callback) { handlers[type] = callback; },
  };
  const status = { textContent: '' };
  vm.runInNewContext(source, {
    document: { querySelector: selector => selector === '.header-notice-history' ? history : status },
    window: { addEventListener(type, callback) { handlers[type] = callback; } },
    requestAnimationFrame: callback => frames.push(callback),
  });
  const flush = () => {
    let attempts = 0;
    while (frames.length) {
      assert(++attempts < 20, 'auto-loading must stop when the panel is filled or all entries are shown');
      frames.shift()();
    }
  };
  flush();
  assert.equal(entries.filter(entry => !entry.hidden).length, 5);
  assert.deepStrictEqual(groups.filter(group => !group.hidden).map(group => group.date), ['2026-11-24', '2026-09-30', '2026-09-22']);
  assert.equal(status.textContent, '');
  height = 200;
  details.open = true;
  handlers.toggle();
  flush();
  assert.equal(entries.filter(entry => !entry.hidden).length, 10);
  assert.equal(history.style.top, '106px', 'the panel must sit six pixels below the update bar, ignoring the lower action row');
  history.scrollTop = 80;
  handlers.scroll();
  flush();
  assert.equal(entries.filter(entry => !entry.hidden).length, 10, 'scrolling away from the bottom must not load everything');
  history.scrollTop = 250;
  handlers.scroll();
  flush();
  assert.equal(entries.filter(entry => !entry.hidden).length, 12);
  assert.equal(history.scrollTop, 250, 'appending the last batch must preserve the scroll position');
  assert.deepStrictEqual(groups.filter(group => !group.hidden).map(group => group.date), ['2026-11-24', '2026-09-30', '2026-09-22', '2026-09-20', '2026-09-19', '2026-09-07']);
  assert.equal(groups.filter(group => group.date === '2026-09-19' && !group.hidden).length, 1, 'a batch boundary in the middle of a date must not duplicate that group');
  assert.equal(status.textContent, 'すべての更新履歴を表示しました');
  handlers.scroll();
  flush();
  assert.equal(entries.filter(entry => !entry.hidden).length, 12, 'end-of-list scrolls must not duplicate entries');
  barBottom = 244;
  parentTop = 120;
  handlers.resize();
  flush();
  assert.equal(history.style.top, '130px', 'resizing must update the anchor even when all entries are already loaded');
  assert.equal(history.scrollTop, 250, 'repositioning the panel must preserve its scroll position');

  entries.forEach((entry, index) => { entry.hidden = index >= 5; });
  // A fresh instance must also fill a tall panel without requiring a scroll event.
  height = 900;
  status.textContent = '';
  frames.length = 0;
  vm.runInNewContext(source, {
    document: { querySelector: selector => selector === '.header-notice-history' ? history : status },
    window: { addEventListener(type, callback) { handlers[type] = callback; } },
    requestAnimationFrame: callback => frames.push(callback),
  });
  flush();
  assert.equal(entries.filter(entry => !entry.hidden).length, 12, 'a tall visible panel must fill itself until the final entry');
}

console.log('PASS: recovered grouped history, lazy scroll batches and ChordTube-first menu');

assert(!html.includes('ChordTube変換ページを新設'),'hide the announcement until URL retrieval is available');
