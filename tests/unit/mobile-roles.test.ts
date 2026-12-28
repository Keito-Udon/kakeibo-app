import { describe, expect, it } from "vitest";

import { roleAction } from "@/mobile/src/account/roles";

// 027 FR-002, FR-003
describe("メンバーに出す役割の操作", () => {
  it("管理者は、他の人の役割を変えられる", () => {
    expect(roleAction(true, "MEMBER", false)).toBe("ADMIN");
    expect(roleAction(true, "ADMIN", false)).toBe("MEMBER");
  });

  it("自分と、一般のメンバーには出さない", () => {
    expect(roleAction(true, "ADMIN", true)).toBeNull();
    expect(roleAction(false, "MEMBER", false)).toBeNull();
    expect(roleAction(false, "ADMIN", false)).toBeNull();
  });
});
