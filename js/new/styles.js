// 新表示のスタイルを、番号順のまま1つの <style> にして head の末尾へ足す
import s1 from "../../css/new/01-structure.css?raw";
import s2 from "../../css/new/02-toolbar.css?raw";
import s3 from "../../css/new/03-frame.css?raw";
import s4 from "../../css/new/04-settings.css?raw";
import s5 from "../../css/new/05-panels.css?raw";
import s6 from "../../css/new/06-theme-rows.css?raw";
import s7 from "../../css/new/07-size.css?raw";

export function addNewStyles(d) {
  const style = d.createElement("style");
  style.id = "cbf-new-style";
  style.textContent = [s1, s2, s3, s4, s5, s6, s7].join("\n");
  d.head.append(style);
}
