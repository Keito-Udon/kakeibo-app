import { expect, test } from "@playwright/test";

import { currentYearMonthJst, todayJst } from "../../lib/date";
import { appSignup, expectError } from "./api-helpers";

const month = currentYearMonthJst();
const today = todayJst();

test("アプリだけで、グループを作って支出と入金と予算を記録できる", async ({ request }) => {
  const user = await appSignup(request, "apir", "はなこ");
  const { headers } = user;
  const { id: userId } = await (await request.get("/api/v1/me", { headers })).json();

  const created = await request.post("/api/v1/groups", { headers, data: { name: "アプリの家" } });
  expect(created.status()).toBe(201);
  const { groupId } = await created.json();
  const base = `/api/v1/groups/${groupId}`;
  const groups = await (await request.get("/api/v1/groups", { headers })).json();
  expect(groups.groups).toEqual([{ id: groupId, name: "アプリの家", role: "ADMIN", useBudget: true }]);
  expect(await (await request.get(base, { headers })).json()).toMatchObject({
    name: "アプリの家",
    role: "ADMIN",
    memberCount: 1,
  });
  const select = await request.put("/api/v1/me/selected-group", { headers, data: { groupId } });
  expect(select.status()).toBe(200);

  const summary = async () =>
    (await request.get(`${base}/months/${month}`, { headers })).json();
  expect(await summary()).toMatchObject({ needsBudgetDecision: true, budget: null });
  const budget = await request.put(`${base}/months/${month}/budget`, {
    headers,
    data: { amount: 20000 },
  });
  expect(budget.status()).toBe(200);

  const expense = {
    amount: 1200,
    title: "ランチ",
    paidById: userId,
    paymentMethod: "CASH",
    spentOn: today,
  };
  const added = await request.post(`${base}/expenses`, { headers, data: expense });
  expect(added.status()).toBe(201);
  const { id: expenseId } = await added.json();
  const one = `${base}/expenses/${expenseId}`;
  expect(await (await request.get(one, { headers })).json()).toMatchObject({
    title: "ランチ",
    canModify: true,
    paidBy: { displayName: "はなこ" },
  });
  expect((await request.patch(one, { headers, data: { amount: 1500 } })).status()).toBe(200);
  expect(await (await request.get(`${base}/days/${today}`, { headers })).json()).toMatchObject({
    total: 1500,
  });

  const deposit = await request.post(`${base}/deposits`, {
    headers,
    data: { amount: 5000, paidById: userId, depositedOn: today },
  });
  expect(deposit.status()).toBe(201);
  const depositPath = `${base}/deposits/${(await deposit.json()).id}`;
  expect((await request.patch(depositPath, { headers, data: { amount: 6000 } })).status()).toBe(200);
  expect(await (await request.get(`${base}/deposits`, { headers })).json()).toMatchObject({
    balance: 4500,
  });

  expect(await summary()).toMatchObject({
    needsBudgetDecision: false,
    remaining: 18500,
    balance: 4500,
    memberTotals: [{ displayName: "はなこ", amount: 1500 }],
  });

  expect((await request.delete(one, { headers })).status()).toBe(204);
  expect((await request.delete(depositPath, { headers })).status()).toBe(204);
  await expectError(await request.get(one, { headers }), 404, "not_found");
});

test("所属していないグループと、他の人の記録と、誤った入力は断る", async ({ request }) => {
  const owner = await appSignup(request, "apio");
  const other = await appSignup(request, "apix");
  const { groupId } = await (
    await request.post("/api/v1/groups", { headers: owner.headers, data: { name: "持ち主の家" } })
  ).json();
  const base = `/api/v1/groups/${groupId}`;
  const { id: ownerId } = await (await request.get("/api/v1/me", { headers: owner.headers })).json();
  const expense = {
    amount: 100,
    title: "お茶",
    paidById: ownerId,
    paymentMethod: "CASH",
    spentOn: today,
  };

  for (const path of [base, `${base}/months/${month}`, `${base}/days/${today}`, `${base}/deposits`]) {
    await expectError(await request.get(path, { headers: other.headers }), 403, "not_member");
  }
  await expectError(
    await request.post(`${base}/expenses`, { headers: other.headers, data: expense }),
    403,
    "not_member",
  );

  const { id } = await (
    await request.post(`${base}/expenses`, { headers: owner.headers, data: expense })
  ).json();
  const invite = await request.post(`/api/groups/${groupId}/invite`, { headers: other.headers });
  expect(invite.status()).toBe(401); // Web版のAPIは、アプリの鍵を受け付けない

  await expectError(
    await request.post(`${base}/expenses`, {
      headers: owner.headers,
      data: { ...expense, amount: 50_000_001 },
    }),
    400,
    "invalid_input",
  );
  await expectError(
    await request.patch(`${base}/expenses/${id}`, { headers: owner.headers, data: { title: "" } }),
    400,
    "invalid_input",
  );
  await expectError(
    await request.post("/api/v1/groups", { headers: owner.headers, data: { name: "あ".repeat(11) } }),
    400,
    "invalid_input",
  );
});
