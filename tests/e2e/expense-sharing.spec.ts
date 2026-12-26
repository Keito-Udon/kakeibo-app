import { test, expect } from "@playwright/test";

import { currentYearMonthJst } from "../../lib/date";
import {
  acceptInvite,
  addExpenseViaApi,
  createGroupWithBudget,
  groupIdOnCalendar,
  signupAndLogin,
  uniqueLoginId,
} from "./helpers";

// 2人での共有と自動反映（quickstart.md シナリオ5、US1 AC6、US2 AC3、FR-009, FR-021）

test("招待されたメンバーはカレンダーに直接進み、相手の変更が数秒以内に反映される", async ({
  browser,
}) => {
  // 2人分の登録と操作があり、標準の30秒では足りないことがある
  test.setTimeout(60_000);
  const thisMonth = currentYearMonthJst();
  const day = `${thisMonth}-12`;

  const contextA = await browser.newContext();
  const pageA = await contextA.newPage();
  await signupAndLogin(pageA, uniqueLoginId("share-a"), "ユーザーA");
  await createGroupWithBudget(pageA, "共有家計簿", 20000);
  const groupId = await groupIdOnCalendar(pageA);

  // ユーザーAがメニューから招待リンクを発行する（FR-024）
  await pageA.getByTestId("header-menu-button").click();
  await pageA.getByTestId("header-menu-invite").click();
  await pageA.getByTestId("invite-generate").click();
  const inviteUrl = await pageA.getByTestId("invite-url").innerText();
  await pageA.goto(`/months/${thisMonth}`);

  // US2 AC3: ユーザーBは参加後、予算決定画面を経ずにカレンダーへ
  const contextB = await browser.newContext();
  const pageB = await contextB.newPage();
  await signupAndLogin(pageB, uniqueLoginId("share-b"), "ユーザーB");
  await acceptInvite(pageB, new URL(inviteUrl).pathname);
  await pageB.waitForURL(`/months/${thisMonth}`);
  await expect(pageB.getByTestId("calendar-group-name")).toHaveText("共有家計簿");
  await expect(pageB.getByTestId("calendar-remaining")).toContainText("20,000円");

  // 追加（FR-021）
  const expense = await addExpenseViaApi(pageA, groupId, 1500, day, "コンビニ");
  await expect(pageB.getByTestId(`calendar-day-amount-${day}`)).toHaveText("1,500", {
    timeout: 10_000,
  });
  await expect(pageB.getByTestId("calendar-remaining")).toContainText("18,500円");

  // 008 FR-030: 他の人が記録した支出は、一般メンバーには編集も削除もできない
  pageB.on("dialog", (dialog) => dialog.accept());
  await pageB.getByTestId(`calendar-day-${day}`).click();
  await pageB.waitForURL(`/days/${day}`);
  const othersItem = pageB.getByTestId("day-expense-item").filter({ hasText: "コンビニ" });
  await expect(othersItem).toContainText("ユーザーA");
  await expect(othersItem.getByTestId("day-expense-edit")).toHaveCount(0);
  await expect(othersItem.getByTestId("day-expense-delete")).toHaveCount(0);
  const url = `/api/groups/${groupId}/expenses/${expense.id}`;
  expect((await pageB.request.patch(url, { data: { amount: 1 } })).status()).toBe(403);
  expect((await pageB.request.delete(url)).status()).toBe(403);
  await pageB.goto(`/expenses/${expense.id}/edit`);
  await pageB.waitForURL(`/days/${day}`);

  // 管理者は、他の人の支出も消せる。自分の支出は本人が編集・削除できる
  expect((await pageA.request.delete(url)).status()).toBe(204);
  const own = await addExpenseViaApi(pageB, groupId, 1500, day, "パン屋");
  const itemB = pageB.getByTestId("day-expense-item").filter({ hasText: "パン屋" });
  await itemB.getByTestId("day-expense-edit").click();
  await pageB.waitForURL(`/expenses/${own.id}/edit`);
  await expect(pageB.getByTestId("expense-form-amount")).toHaveValue("1500");
  await pageB.getByTestId("expense-form-amount").fill("2000");
  await pageB.getByTestId("expense-form-submit").click();
  await pageB.waitForURL(`/days/${day}`);

  // Bの編集がAのカレンダーに数秒以内に反映される（FR-021）
  await expect(pageA.getByTestId(`calendar-day-amount-${day}`)).toHaveText("2,000", {
    timeout: 10_000,
  });
  await expect(pageA.getByTestId("calendar-remaining")).toContainText("18,000円");

  // Bが自分の支出を削除すると、Aのカレンダーから消える
  await itemB.getByTestId("day-expense-delete").click();
  await expect(pageB.getByTestId("day-empty")).toBeVisible();
  await expect(pageA.getByTestId(`calendar-day-amount-${day}`)).toHaveCount(0, { timeout: 10_000 });
  await expect(pageA.getByTestId("calendar-remaining")).toContainText("20,000円");
  await pageB.getByTestId("day-back").click();
  await pageB.waitForURL(`/months/${thisMonth}`);

  // 予算の変更も相手に反映される（FR-009）
  const budget = await pageA.request.put(`/api/groups/${groupId}/months/${thisMonth}/budget`, {
    data: { amount: 30000 },
  });
  expect(budget.status()).toBe(200);
  await expect(pageB.getByTestId("calendar-remaining")).toContainText("30,000円", {
    timeout: 10_000,
  });

  await contextA.close();
  await contextB.close();
});
