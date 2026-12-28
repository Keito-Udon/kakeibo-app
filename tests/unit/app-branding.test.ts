import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { APP_NAME, CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/app-info";
import * as appContact from "@/mobile/src/contact";

// 023 FR-001、research.md #1
const { expo } = JSON.parse(readFileSync("mobile/app.json", "utf8"));

describe("名前", () => {
  it("Web版とアプリで「さいふの輪」", () => {
    expect(APP_NAME).toBe("さいふの輪");
    expect(expo.name).toBe(APP_NAME);
  });

  it("内部で使う名前は変えない（FR-004）", () => {
    expect(expo.slug).toBe("kakeibo");
    expect(expo.scheme).toBe("kakeibo");
  });
});

// PNG の見出しから大きさと色の形式を読む。2 は透明を持たないカラー
const png = (path: string) => {
  const data = readFileSync(path);
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20), colorType: data[25] };
};

describe("アイコン（FR-003）", () => {
  it("アプリのアイコンは1024×1024で、透明がない", () => {
    expect(png("mobile/assets/icon.png")).toEqual({ width: 1024, height: 1024, colorType: 2 });
  });

  it("起動の画面を指定している", () => {
    const [, splash] = expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === "expo-splash-screen") ?? [];
    expect(splash).toMatchObject({ image: "./assets/splash-icon.png", backgroundColor: "#0f766e" });
  });

  it("Web版はA案のアイコンで、初期の見本は残っていない", () => {
    expect(png("app/icon.png")).toEqual({ width: 192, height: 192, colorType: 2 });
    expect(png("app/apple-icon.png")).toEqual({ width: 180, height: 180, colorType: 2 });
    for (const sample of ["app/favicon.ico", "public/next.svg", "public/vercel.svg"]) {
      expect(existsSync(sample), sample).toBe(false);
    }
  });
});

// 025 FR-006
describe("問い合わせ・通報のメール", () => {
  it("Web版とアプリで宛先と件名が同じで、本文は空", () => {
    expect(appContact.CONTACT_EMAIL).toBe(CONTACT_EMAIL);
    expect(appContact.CONTACT_MAILTO).toBe(CONTACT_MAILTO);
    expect(CONTACT_MAILTO).toBe(
      `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("さいふの輪 問い合わせ・通報")}`,
    );
  });
});
