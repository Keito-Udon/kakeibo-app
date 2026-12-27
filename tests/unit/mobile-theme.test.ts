import { describe, expect, it, vi } from "vitest";

import { createThemeStore } from "../../mobile/src/theme/store";
import { THEMES } from "../../mobile/src/theme/themes";

// 022、research.md
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

const storage = (saved: string | null = null) => ({
  read: vi.fn(() => saved),
  write: vi.fn(async (value: string) => {
    saved = value;
  }),
});

describe("テーマの色", () => {
  it("6色で、名前も値も重ならず、最初は緑", () => {
    expect(THEMES.map((t) => t.label)).toEqual(["緑", "青", "紫", "ピンク", "オレンジ", "グレー"]);
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(6);
    expect(new Set(THEMES.map((t) => t.color)).size).toBe(6);
    expect(THEMES[0].color).toBe("#0f766e");
  });

  it.each(THEMES)("$label は、白と背景の色に対して読める", ({ color }) => {
    expect(contrast(color, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(color, "#f6f7f9")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("選んだ色の管理", () => {
  it("保存がなければ緑、あれば保存した色", () => {
    expect(createThemeStore(storage()).get().id).toBe("green");
    expect(createThemeStore(storage("blue")).get().id).toBe("blue");
  });

  it("知らない値や、読み込みの失敗は緑", () => {
    expect(createThemeStore(storage("rainbow")).get().id).toBe("green");
    const broken = { ...storage(), read: () => { throw new Error("read"); } };
    expect(createThemeStore(broken).get().id).toBe("green");
  });

  it("変えると保存して、購読者に伝える。解除した後は伝えない", async () => {
    const files = storage();
    const store = createThemeStore(files);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    await store.select("purple");
    expect(store.get().id).toBe("purple");
    expect(files.write).toHaveBeenCalledWith("purple");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    await store.select("blue");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("保存に失敗しても、色は変わる", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const store = createThemeStore({ read: () => null, write: async () => { throw new Error("full"); } });
    await expect(store.select("pink")).resolves.toBeUndefined();
    expect(store.get().id).toBe("pink");
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
