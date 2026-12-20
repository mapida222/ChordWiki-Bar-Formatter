// 表示の切り替えは全体の表示設定の中に置く。index.html にはボタンがあり、old.html には足す
export function addUiSwitch(w) {
  const d = w.document;
  const host = d.querySelector('#display-settings-body');
  if (!host) return;
  const choice = w.CBFLayoutChoice;
  let b = d.getElementById('layout-switch');
  if (!b) {
    b = Object.assign(d.createElement('button'), { type: 'button', id: 'layout-switch', className: 'text-button', textContent: '新表示へ戻す' });
    b.style.cssText = 'display:block;margin:8px 0 0 auto';
    host.append(b);
  }
  b.onclick = () => {
    const toOld = d.documentElement.dataset.cbfView === 'new';
    choice.save(toOld ? 'old' : 'new');
    w.location.assign((toOld ? './old.html' : './') + w.location.search);
  };
}
