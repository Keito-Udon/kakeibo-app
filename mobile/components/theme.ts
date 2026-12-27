import { File, Paths } from "expo-file-system";
import { useSyncExternalStore } from "react";

import { createThemeStore } from "../src/theme/store";

// 変わらない色。強調の色は useAccent() で受け取る（022）
export const colors = {
  background: "#f6f7f9",
  surface: "#ffffff",
  text: "#1f2933",
  muted: "#616e7c",
  border: "#cbd2d9",
  onPrimary: "#ffffff",
  danger: "#b42318",
};

// 秘密ではないので、ファイルに色の名前だけを保存する（022 research.md #2）
const themeFile = () => new File(Paths.document, "theme");

export const themeStore = createThemeStore({
  read: () => (themeFile().exists ? themeFile().textSync() : null),
  async write(value) {
    const file = themeFile();
    if (!file.exists) file.create();
    await file.write(value);
  },
});

export const useTheme = () => useSyncExternalStore(themeStore.subscribe, themeStore.get);
export const useAccent = () => useTheme().color;
