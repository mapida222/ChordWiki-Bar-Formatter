// ヘッダーの太陽（ライト）・月（ダーク）の切り替え。全ページ共通で、テーマは同じキーに保存する。
// ページにテーマの選択欄がある時は、その欄の値を変えて各ページの反映処理に任せる。
const THEME_STORAGE_KEY = "chordWikiBarFormatter.theme.v1";
const isTheme = (value) => value === "light" || value === "dark";

export function setUpThemeToggle(w) {
  const d = w.document;
  const root = d.documentElement;
  const buttons = [...d.querySelectorAll(".theme-toggle [data-theme-choice]")];
  if (!buttons.length) return;
  const select = d.querySelector("#setting-theme, #committed-theme");
  const read = () => { try { return w.localStorage.getItem(THEME_STORAGE_KEY); } catch (_error) { return null; } };
  const save = (theme) => { try { w.localStorage.setItem(THEME_STORAGE_KEY, theme); } catch (_error) {} };
  const current = () => root.dataset.theme === "dark" ? "dark" : "light";
  const mark = () => buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.themeChoice === current())));
  const apply = (theme) => {
    if (select) {
      select.value = theme;
      select.dispatchEvent(new w.Event("input", { bubbles: true }));
      select.dispatchEvent(new w.Event("change", { bubbles: true }));
    } else root.dataset.theme = theme;
    mark();
  };
  buttons.forEach((button) => button.addEventListener("click", (event) => {
    event.preventDefault();
    apply(button.dataset.themeChoice);
    save(button.dataset.themeChoice);
  }));
  select?.addEventListener("change", () => { if (isTheme(select.value)) save(select.value); });
  new w.MutationObserver(mark).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  w.addEventListener("storage", (event) => {
    if (event.key === THEME_STORAGE_KEY && isTheme(event.newValue) && event.newValue !== current()) apply(event.newValue);
  });
  const saved = read();
  if (isTheme(saved) && saved !== current()) apply(saved);
  else mark();
}
