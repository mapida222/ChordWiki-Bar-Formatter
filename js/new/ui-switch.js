// 表示の切り替えは全体の表示設定の中に置く
export function addUiSwitch(w) {
  const d = w.document;
  const host = d.querySelector('#display-settings-body');
  if (!host || d.getElementById('layout-switch')) return;
  const choice = w.CBFLayoutChoice;
  const b = Object.assign(d.createElement('button'), { type: 'button', id: 'layout-switch', className: 'text-button', textContent: choice.old ? '新表示へ戻す' : '旧表示へ戻す' });
  b.style.cssText = 'display:block;margin:8px 0 0 auto';
  b.onclick = () => { choice.save(choice.old ? 'new' : 'old'); w.location.reload(); };
  host.append(b);
}
