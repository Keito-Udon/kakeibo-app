import { describe, expect, it } from "vitest";

import { backupName, expired, latest } from "@/scripts/db-files";

// 031 FR-005
const at = (iso: string) => new Date(iso);

describe("控えのファイル", () => {
  it("名前に日時が入る", () => {
    expect(backupName(at("2026-12-28T09:05:07Z"))).toBe("kakeibo-20261228-090507.dump");
  });

  it("一番新しい控えを選ぶ（控え以外は見ない）", () => {
    const names = [
      "kakeibo-20261201-000000.dump",
      "kakeibo-20261228-000000.dump",
      "kakeibo-20261228-000000.dump.json",
      "zzz.dump",
    ];
    expect(latest(names)).toBe("kakeibo-20261228-000000.dump");
    expect(latest([])).toBeNull();
  });

  it("30日より古い控えと記録だけを消す", () => {
    const names = [
      "kakeibo-20261127-000000.dump",
      "kakeibo-20261127-000000.dump.json",
      "kakeibo-20261128-090000.dump",
      "kakeibo-20261228-000000.dump",
      "memo-20200101-000000.txt",
    ];
    expect(expired(names, at("2026-12-28T00:00:00Z"))).toEqual([
      "kakeibo-20261127-000000.dump",
      "kakeibo-20261127-000000.dump.json",
    ]);
  });
});
