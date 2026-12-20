// ROW-042：PC幅（700px以上）の新表示の入口。
// 全体の表示設定の「旧表示へ戻す」で従来の配置に戻せる（選択は layout-choice.js が読む）。
import { addNewStyles } from "./styles.js";
import { buildScreen } from "./build.js";
import { alignSettingsColumns } from "./settings-columns.js";
import { showRowState } from "./row-state.js";
import { keepCorrectionLayers, keepScrollOnRowSwitch, typeWithoutIme, keepPageScrolling } from "./keyboard.js";
import { tidyHelp } from "./help.js";
import { addFrameGrips } from "./frame-grips.js";
import { addUiSwitch } from "./ui-switch.js";

export function startNewScreen(w) {
  const choice = w.CBFLayoutChoice;
  if (!choice || w.innerWidth < 700) return;
  if (!choice.old) {
    addNewStyles(w.document);
    const { settings } = buildScreen(w);
    alignSettingsColumns(w, settings);
    showRowState(w.document);
    keepCorrectionLayers(w.document);
    keepScrollOnRowSwitch(w.document);
    keepPageScrolling(w.document);
    typeWithoutIme(w.document);
    tidyHelp(w);
    addFrameGrips(w);
  }
  addUiSwitch(w);
}

startNewScreen(window);
