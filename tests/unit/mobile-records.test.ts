import { describe, expect, it } from "vitest";

import { createClient, NetworkError, type Tokens } from "../../mobile/src/api/client";
import * as records from "../../mobile/src/records/api";

const tokens: Tokens = {
  accessToken: "access",
  accessExpiresAt: "2026-12-26T00:15:00.000Z",
  refreshToken: "refresh",
  refreshExpiresAt: "2027-01-25T00:00:00.000Z",
};

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const offline = () => Promise.reject(new TypeError("offline"));

function setup(replies: Record<string, () => Response | Promise<Response>>) {
  const calls: string[] = [];
  const bodies: unknown[] = [];
  const client = createClient({
    baseUrl: "http://host",
    fetch: async (url, init) => {
      const call = `${init.method} ${url.replace("http://host/api/v1", "")}`;
      calls.push(call);
      bodies.push(init.body ? JSON.parse(init.body as string) : undefined);
      return replies[call]();
    },
    store: { load: async () => tokens, save: async () => {}, clear: async () => {} },
  });
  return { client, calls, bodies };
}

const family = { id: "g1", name: "家族", role: "ADMIN", useBudget: true };
const month = { yearMonth: "2026-12", spent: 0 };
const homeReplies = (groups: unknown[]) => ({
  "GET /me": () => json(200, { id: "me", displayName: "はなこ", selectedGroupId: null }),
  "GET /groups": () => json(200, { groups }),
});

describe("表示の内容（017 US1）", () => {
  it("カレンダーは、表示中のグループの月を読む", async () => {
    const { client } = setup({
      ...homeReplies([family]),
      "GET /groups/g1/months/2026-12": () => json(200, month),
    });
    await expect(records.loadCalendar(client, "2026-12")).resolves.toEqual({
      group: family,
      month,
    });
  });

  it("グループがなければ、月は読まない", async () => {
    const { client, calls } = setup(homeReplies([]));
    await expect(records.loadCalendar(client, "2026-12")).resolves.toEqual({
      group: null,
      month: null,
    });
    expect(calls).not.toContain("GET /groups/g1/months/2026-12");
  });

  it("日の一覧", async () => {
    const day = { date: "2026-12-27", total: 0, expenses: [] };
    const { client } = setup({ "GET /groups/g1/days/2026-12-27": () => json(200, day) });
    await expect(records.loadDay(client, "g1", "2026-12-27")).resolves.toEqual(day);
  });
});

const draft: records.ExpenseDraft = {
  amount: "１,５００",
  title: "スーパー",
  memo: "",
  paidById: "me",
  paymentMethod: "CASH",
  fundSource: "WALLET",
  spentOn: "2026-12-27",
};

describe("支出（017 US2）", () => {
  it("追加は、金額を数にして送る（全角と区切りも受け付ける）", async () => {
    const { client, bodies } = setup({ "POST /groups/g1/expenses": () => json(201, {}) });
    await records.saveExpense(client, "g1", draft);
    expect(bodies).toEqual([{ ...draft, amount: 1500 }]);
  });

  it.each([
    ["金額が空", { amount: "" }, "金額は整数で"],
    ["金額が小数", { amount: "1.5" }, "金額は整数で"],
    ["タイトルが空", { title: "  " }, "タイトルを入力"],
  ])("%sなら送らない", async (_name, override, message) => {
    const { client, calls } = setup({});
    await expect(records.saveExpense(client, "g1", { ...draft, ...override })).rejects.toThrow(
      message,
    );
    expect(calls).toEqual([]);
  });

  it("編集と削除", async () => {
    const { client, calls } = setup({
      "PATCH /groups/g1/expenses/e1": () => json(200, {}),
      "DELETE /groups/g1/expenses/e1": () => new Response(null, { status: 204 }),
    });
    await records.saveExpense(client, "g1", draft, "e1");
    await records.deleteExpense(client, "g1", "e1");
    expect(calls).toEqual(["PATCH /groups/g1/expenses/e1", "DELETE /groups/g1/expenses/e1"]);
  });

  // 030 FR-003
  it("追加は送信の番号を送り、編集は送らない", async () => {
    const { client, bodies } = setup({
      "POST /groups/g1/expenses": () => json(201, {}),
      "PATCH /groups/g1/expenses/e1": () => json(200, {}),
    });
    await records.saveExpense(client, "g1", draft, undefined, "request-id-000001");
    await records.saveExpense(client, "g1", draft, "e1", "request-id-000001");
    expect(bodies[0]).toMatchObject({ requestId: "request-id-000001" });
    expect(bodies[1]).not.toHaveProperty("requestId");
  });

  it("追加で通信に失敗したら、確認を促す（二重の記録を防ぐ）", async () => {
    const { client } = setup({ "POST /groups/g1/expenses": offline });
    await expect(records.saveExpense(client, "g1", draft)).rejects.toThrow(records.UNCONFIRMED);
  });

  it("編集で通信に失敗した場合は、やり直せる", async () => {
    const { client } = setup({ "PATCH /groups/g1/expenses/e1": offline });
    await expect(records.saveExpense(client, "g1", draft, "e1")).rejects.toBeInstanceOf(
      NetworkError,
    );
  });

  it("支払者の候補は今のメンバー。抜けた人の記録は、その人も残す", () => {
    const members = [{ userId: "me", displayName: "はなこ" }];
    expect(records.payerOptions(members)).toEqual([{ value: "me", label: "はなこ" }]);
    expect(records.payerOptions(members, { id: "old", displayName: "太郎" })).toEqual([
      { value: "me", label: "はなこ" },
      { value: "old", label: "太郎" },
    ]);
    expect(records.payerOptions(members, { id: "me", displayName: "はなこ" })).toHaveLength(1);
  });
});

describe("予算（017 US3）", () => {
  it("額を数にして送る", async () => {
    const { client, bodies } = setup({
      "PUT /groups/g1/months/2026-12/budget": () => json(200, {}),
    });
    await records.setBudget(client, "g1", "2026-12", "30,000");
    expect(bodies).toEqual([{ amount: 30000 }]);
  });

  it("空欄は送らない", async () => {
    const { client, calls } = setup({});
    await expect(records.setBudget(client, "g1", "2026-12", "")).rejects.toThrow("金額は整数で");
    expect(calls).toEqual([]);
  });
});

describe("入金（017 US4）", () => {
  const deposit = { amount: "10000", paidById: "me", depositedOn: "2026-12-27", memo: "" };

  it("一覧と残高", async () => {
    const data = { balance: 100, deposits: [] };
    const { client } = setup({ "GET /groups/g1/deposits": () => json(200, data) });
    await expect(records.loadDeposits(client, "g1")).resolves.toEqual(data);
  });

  it("追加、編集、削除", async () => {
    const { client, calls, bodies } = setup({
      "POST /groups/g1/deposits": () => json(201, {}),
      "PATCH /groups/g1/deposits/d1": () => json(200, {}),
      "DELETE /groups/g1/deposits/d1": () => new Response(null, { status: 204 }),
    });
    await records.saveDeposit(client, "g1", deposit);
    await records.saveDeposit(client, "g1", deposit, "d1");
    await records.deleteDeposit(client, "g1", "d1");
    expect(calls).toEqual([
      "POST /groups/g1/deposits",
      "PATCH /groups/g1/deposits/d1",
      "DELETE /groups/g1/deposits/d1",
    ]);
    expect(bodies[0]).toEqual({ ...deposit, amount: 10000 });
  });

  it("追加で通信に失敗したら、確認を促す", async () => {
    const { client } = setup({ "POST /groups/g1/deposits": offline });
    await expect(records.saveDeposit(client, "g1", deposit)).rejects.toThrow(records.UNCONFIRMED);
  });
});
