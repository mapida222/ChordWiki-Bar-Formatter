// 「行修正で使える記号」の見せ方の見本（本番には読み込まれない）。
// out の文字列は js/core/converter.js にダミー歌詞を通した実際の変換結果。
(function () {
  "use strict";

  const BASE = {
    2: "[|][C][----]あさの[G][----]ひかり[|]",
    4: "[|][C][----]あさの[G][----]ひかりに[|][Am][----]ゆれる[F][----]かぜ[|]"
  };

  const GROUPS = [
    { id: "length", name: "長さ", lead: "何も打たないと自動で ----", items: [
      { sym: "0〜9", name: "ハイフンの数", note: "左のコードから順に1文字ずつ。足りない右側は自動", code: "26", n: 2, out: "[|][C][--]あさの[G][--]ひ[----]かり[|]" },
      { sym: "a〜i", name: "10個以上", note: "a=10 b=11 c=12 d=13 e=14 f=15 g=16 h=24 i=32", code: "a6", n: 2, out: "[|][C][----][----][|][--]あさの[G][--]ひ[----]かり[|]" },
      { sym: "*", name: "半分の長さ（＝）", note: "数字の前に付ける", code: "4*4", n: 2, out: "[|][C][----]あさの[G][====]ひかり[|]" }
    ] },
    { id: "accent", name: "アクセント・白玉", lead: "音の出し方", items: [
      { sym: "^", name: "アクセント（＞）", note: "数字の前。^^4 で ＞＞、^*4 で ≧", code: "^44", n: 2, out: "[|][C][>---]あさの[G][----]ひかり[|]" },
      { sym: "@", name: "白玉（○）", note: "後ろに長さを続けて書ける", code: "@44", n: 2, out: "[|][C][○][----]あさの[G][----]ひかり[|]" }
    ] },
    { id: "sync", name: "食い", lead: "次のコードを早く鳴らす", items: [
      { sym: "s", name: "- 1個ぶん食う", note: "次のコードの前に。行頭にも書ける", code: "4s4", n: 2, out: "[|][C][---]あさの[G][-]ひ[----]かり[|]" },
      { sym: "*s", name: "＝ 1個ぶん食う", note: "次のコードの前に。行頭にも書ける", code: "4*s4", n: 2, out: "[|][C][---=]あさの[G][=]ひ[----]かり[|]" }
    ] },
    { id: "bar", name: "小節線", lead: "区切りを変える", items: [
      { sym: "|", name: "ここを小節の頭に", note: "コードの指定の間に置く", code: "8|444", n: 4, out: "[C][----][----]あさの[|][G][----]ひかりに[Am][----]ゆれる[|][F][----]かぜ[|]" },
      { sym: "/", name: "アウフタクトの切れ目", note: "/ の後ろから通常の小節", code: "2/844", n: 4, out: "[C][--]あさの[|][G][----][----]ひかりに[|][Am][----]ゆれる[F][----]かぜ[|]" },
      { sym: "x", name: "小節線を消す", note: "コードの指定の後ろに付ける", code: "44x44", n: 4, out: "[|][C][----]あさの[G][----]ひかりに[Am][----]ゆれる[F][----]かぜ[|]" }
    ] }
  ];

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function parse(text) {
    return [...text.matchAll(/\[([^\]]*)\]|([^\[]+)/g)].map((m) => (m[1] !== undefined ? { mark: m[1] } : { lyric: m[2] }));
  }

  // 自動の結果と比べ、増えた記号（add）と消えた小節線（gone）を調べる
  function diff(base, next) {
    const a = base.filter((t) => t.mark !== undefined).map((t) => t.mark);
    const b = next.filter((t) => t.mark !== undefined).map((t) => t.mark);
    const l = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i -= 1) for (let j = b.length - 1; j >= 0; j -= 1) l[i][j] = a[i] === b[j] ? l[i + 1][j + 1] + 1 : Math.max(l[i + 1][j], l[i][j + 1]);
    const added = new Set();
    const gone = new Set();
    let i = 0;
    let j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) { i += 1; j += 1; }
      else if (j < b.length && (i >= a.length || l[i][j + 1] >= l[i + 1][j])) { added.add(j); j += 1; }
      else { if (a[i] === "|") gone.add(j); i += 1; }
    }
    return { added, gone };
  }

  function score(item) {
    const tokens = parse(item.out);
    const { added, gone } = diff(parse(BASE[item.n]), tokens);
    const columns = [{ top: "", lyric: "" }];
    let index = 0;
    tokens.forEach((t) => {
      let column = columns[columns.length - 1];
      if (t.lyric !== undefined) { column.lyric += t.lyric; return; }
      if (column.lyric) { column = { top: "", lyric: "" }; columns.push(column); }
      if (gone.has(index)) column.top += '<i class="mk-gone" title="消えた小節線">|</i>';
      const kind = t.mark === "|" ? "bar" : /^[A-G]/.test(t.mark) ? "chord" : "beat";
      column.top += `<b class="mk-${kind}${kind !== "chord" && added.has(index) ? " mk-hit" : ""}">${esc(t.mark)}</b>`;
      index += 1;
    });
    return `<span class="mk-score">${columns.map((c) => `<span><span class="mk-top">${c.top}</span><span class="mk-lyric">${esc(c.lyric) || "&nbsp;"}</span></span>`).join("")}</span>`;
  }

  const chips = (group) => group.items.map((i) => `<code class="mk-chip">${esc(i.sym)}</code>`).join("");
  const row = (item) => `<div class="mk-row"><code class="mk-chip">${esc(item.sym)}</code><div class="mk-mean"><strong>${esc(item.name)}</strong><small>${esc(item.note)}</small></div><code class="mk-code" title="修正値の欄に打つ例">${esc(item.code)}</code><span class="mk-arrow">→</span>${score(item)}</div>`;

  const guide = document.querySelector(".correction-input-guide");
  const guideHome = guide.parentElement;
  const guideBody = guide.querySelector(".correction-input-guide-body");
  const toggle = guide.querySelector("#guide-toggle-all");
  const originalBody = guideBody.innerHTML;
  const bottom = document.querySelector(".ui-bottom");
  const bar = document.querySelector(".ui-row.lab-bar");
  const work = bar.parentElement;

  const wide = document.createElement("section");
  wide.className = "ui mk-wide";
  wide.hidden = true;
  bottom.before(wide);

  const dock = document.createElement("div");
  dock.className = "mk-dock";
  dock.hidden = true;
  dock.innerHTML = `<div class="mk-dockbar"><span class="mk-docklabel">記号</span>${GROUPS.map((g) => `<button type="button" data-group="${g.id}" aria-expanded="false"><span>${g.name}</span>${chips(g)}</button>`).join("")}</div><div class="mk-pop" hidden></div>`;
  bar.after(dock);
  const pop = dock.querySelector(".mk-pop");
  work.classList.add("mk-work");

  function openGroup(id) {
    const group = GROUPS.find((g) => g.id === id);
    dock.querySelectorAll("button[data-group]").forEach((b) => b.setAttribute("aria-expanded", String(b.dataset.group === id)));
    pop.hidden = !group;
    if (group) pop.innerHTML = `<header><strong>${group.name}</strong><span>${group.lead}</span><button type="button" class="mk-close" aria-label="閉じる">×</button></header>${group.items.map(row).join("")}<p class="mk-foot">開いたまま、左の「修正値」に打てます。黄色は変わる所、点線は消える小節線です。</p>`;
  }
  dock.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.classList.contains("mk-close")) openGroup(null);
    else openGroup(button.getAttribute("aria-expanded") === "true" ? null : button.dataset.group);
  });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") openGroup(null); });

  const VIEWS = {
    now: { label: "今のまま", good: "閉じていれば場所を取らない", bad: "打つ欄から遠い。押すまで例が見えない。全部開くと長い文章になる" },
    a: { label: "案A ジャンルで開く", good: "今と同じ場所で変更が小さい。閉じていても中の記号が見える。1回押すと仲間の例がまとめて出る", bad: "打つ欄から遠いまま。違うジャンルは開き直しか、開いた分だけ長くなる" },
    b: { label: "案B 全部見える早見表", good: "押さずに全部を見比べられる。ブラウザーの検索にも掛かる", bad: "高さが約2倍以上になる。打つ欄から遠いまま" },
    c: { label: "案C 打つ欄のすぐ上（推奨）", good: "打ちながら見られる（修正値の列は隠れない）。常に見えるボタンは4つだけ。下の欄はなくせる", bad: "開いている間は右の譜面が一部隠れる。表が少し下がる。作る量が一番多く、スマホは今の記号バーとの調整が必要" }
  };

  const switcher = document.createElement("div");
  switcher.className = "mk-switch";
  switcher.innerHTML = `<div class="mk-tabs">${Object.entries(VIEWS).map(([key, v]) => `<a href="#${key}" data-view="${key}">${v.label}</a>`).join("")}</div><p class="mk-judge"></p>`;
  document.body.prepend(switcher);

  function panelA() {
    guideBody.innerHTML = `<div class="mk-groups">${GROUPS.map((g, i) => `<details class="mk-group"${i === 0 ? " open" : ""}><summary><strong>${g.name}</strong><span class="mk-chips">${chips(g)}</span></summary>${g.items.map(row).join("")}</details>`).join("")}</div><p class="mk-foot">黄色は変わる所、点線は消える小節線です。</p>`;
  }

  function panelB() {
    guideBody.innerHTML = `<div class="mk-table">${GROUPS.map((g) => `<section><h4>${g.name}<span>${g.lead}</span></h4>${g.items.map(row).join("")}</section>`).join("")}</div><p class="mk-foot">黄色は変わる所、点線は消える小節線です。</p>`;
  }

  function show() {
    const view = VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : "c";
    switcher.querySelectorAll("a").forEach((a) => a.toggleAttribute("aria-current", a.dataset.view === view));
    switcher.querySelector(".mk-judge").innerHTML = `<b>良い点</b> ${VIEWS[view].good}<br><b>気になる点</b> ${VIEWS[view].bad}`;
    openGroup(null);
    dock.hidden = view !== "c";
    wide.hidden = view !== "b";
    guide.hidden = view === "c";
    toggle.hidden = view === "b";
    guide.classList.toggle("mk-new", view === "a" || view === "b");
    (view === "b" ? wide : guideHome).prepend(guide);
    if (view === "a") panelA();
    else if (view === "b") panelB();
    else guideBody.innerHTML = originalBody;
    updateToggle();
    if (view === "c") openGroup("length");
    requestAnimationFrame(() => {
      const target = view === "c" ? work : view === "b" ? wide : guide;
      window.scrollTo(0, Math.max(0, target.getBoundingClientRect().top + window.scrollY - switcher.offsetHeight - (view === "a" || view === "now" ? 40 : 8)));
    });
  }

  const items = () => [...guideBody.querySelectorAll("details")];
  function updateToggle() {
    const all = items().length > 0 && items().every((d) => d.open);
    toggle.textContent = all ? "すべてを閉じる▲" : "詳細を全て表示▼";
  }
  toggle.addEventListener("click", () => {
    const open = !items().every((d) => d.open);
    items().forEach((d) => { d.open = open; });
    updateToggle();
  });
  guideBody.addEventListener("toggle", updateToggle, true);

  document.title = "記号欄の見本（コバッター）";
  window.addEventListener("hashchange", show);
  show();
}());
