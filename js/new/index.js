// ROW-042：新表示（index.html）の操作をつなぐ。配置は index.html に書いてある。
import { setUpRowEdit } from "./row-edit.js";
import { connectScreen } from "./screen.js";
import { alignSettingsColumns } from "./settings-columns.js";
import { showRowState } from "./row-state.js";
import { keepCorrectionLayers, keepScrollOnRowSwitch, typeWithoutIme, keepPageScrolling } from "./keyboard.js";
import { addFrameGrips } from "./frame-grips.js";
import { addUiSwitch } from "./ui-switch.js";

export function startNewScreen(w) {
  setUpRowEdit(w);
  const { settings } = connectScreen(w);
  alignSettingsColumns(w, settings);
  showRowState(w.document);
  keepCorrectionLayers(w.document);
  keepScrollOnRowSwitch(w.document);
  keepPageScrolling(w.document);
  typeWithoutIme(w.document);
  addFrameGrips(w);
  addUiSwitch(w);
}
