import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { MENU_ITEMS, menuItems } from "@/mobile/src/menu";

// 026 contracts/menu.md
const NAMES = [
  "入金",
  "メンバー",
  "招待リンク",
  "グループ作成",
  "招待リンクで参加",
  "グループ切り替え",
  "テーマ色",
  "復旧コード",
  "アカウントの削除",
  "問い合わせ・通報",
  "利用規約",
  "プライバシーポリシー",
  "ログアウト",
];

describe("アプリのメニュー", () => {
  it("項目の順と名前（FR-004）", () => {
    expect(menuItems(true).map((item) => item.label)).toEqual(NAMES);
  });

  it("グループがない利用者には、グループの項目を出さない", () => {
    expect(menuItems(false).map((item) => item.label)).toEqual(
      NAMES.filter((name) => !["入金", "メンバー", "招待リンク", "グループ切り替え"].includes(name)),
    );
  });

  it("Web版にもある項目は、同じ名前", () => {
    const web = readFileSync("components/header-menu.tsx", "utf8");
    // 参加とテーマ色はアプリだけ。削除の名前は025でそろえる
    const appOnly = ["join", "theme", "delete-account"];
    for (const item of MENU_ITEMS.filter(({ id }) => !appOnly.includes(id))) {
      expect(web).toMatch(new RegExp(`\\n\\s+${item.label}\\r?\\n`));
    }
  });
});
