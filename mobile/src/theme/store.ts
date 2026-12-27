// 今の色と、その保存。React Native を読み込まない（022 research.md #1、#2）
import { type Theme, type ThemeId, THEMES } from "./themes";

export type ThemeStorage = {
  read(): string | null; // 起動の直後にちらつかないように、同期で読む
  write(value: string): Promise<void>;
};

const find = (id: string | null) => THEMES.find((theme) => theme.id === id) ?? THEMES[0];

export function createThemeStore(storage: ThemeStorage) {
  let current: Theme = THEMES[0];
  try {
    current = find(storage.read());
  } catch (error) {
    console.warn("theme.read_failed", error);
  }
  const listeners = new Set<() => void>();

  return {
    get: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    // 先に画面へ反映する。保存に失敗しても、開いている間は選んだ色にする
    async select(id: ThemeId) {
      current = find(id);
      listeners.forEach((listener) => listener());
      try {
        await storage.write(current.id);
      } catch (error) {
        console.warn("theme.write_failed", error);
      }
    },
  };
}
