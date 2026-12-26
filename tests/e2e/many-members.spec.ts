import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { test, expect, type Page } from "@playwright/test";

import { addMonths, currentYearMonthJst } from "../../lib/date";
import {
  createGroupWithBudget,
  groupIdOnCalendar,
  signupAndLogin,
  uniqueLoginId,
} from "./helpers";

// 012: 多人数の表示

const thisMonth = currentYearMonthJst();
const prisma = new PrismaClient();
const userIds: string[] = [];

test.afterAll(async () => {
  await prisma.$disconnect();
});

// 画面から登録すると時間がかかるので、他のメンバーはデータベースに直接足す。支払額は i 番目が i * 100 円
async function addMembers(groupId: string, count: number) {
  const users = Array.from({ length: count }, (_, i) => ({
    id: randomUUID(),
    loginId: `many_${randomUUID().slice(0, 12)}`,
    displayName: `部員${i + 1}`,
    passwordHash: "x",
  }));
  await prisma.user.createMany({ data: users });
  await prisma.groupMember.createMany({ data: users.map((u) => ({ userId: u.id, groupId })) });
  await prisma.expenseRecord.createMany({
    data: users.map((u, i) => ({
      groupId,
      amount: (i + 1) * 100,
      title: "t",
      spentOn: `${thisMonth}-05`,
      paymentMethod: "CASH" as const,
      paidById: u.id,
      createdById: u.id,
    })),
  });
  userIds.push(...users.map((u) => u.id));
  return users;
}

async function setup(page: Page, others: number) {
  await page.setViewportSize({ width: 375, height: 812 });
  await signupAndLogin(page, uniqueLoginId("many"), "部長");
  await createGroupWithBudget(page, "大きな部", 100000);
  const groupId = await groupIdOnCalendar(page);
  const users = await addMembers(groupId, others);
  await page.reload();
  return { groupId, users };
}

const items = (page: Page) => page.getByTestId("member-spending-item");

test("20人のグループは上位5人と残りを表示し、カレンダーが読める", async ({ page }) => {
  await setup(page, 19);

  await expect(items(page)).toHaveCount(5);
  await expect(items(page).first()).toContainText("部員19");
  // 残りは15人: 部員1〜14（10,500円）と部長（0円）
  await expect(page.getByTestId("member-spending-more")).toContainText("ほか15人");
  await expect(page.getByTestId("member-spending-more")).toContainText("10,500円");

  const grid = (await page.getByTestId("calendar-grid").boundingBox())!;
  const more = (await page.getByTestId("member-spending-more").boundingBox())!;
  expect(more.y + more.height - grid.y).toBeLessThan(grid.height * 1.3);

  await page.getByTestId("calendar-next").click();
  await page.waitForURL(`/months/${addMonths(thisMonth, 1)}`);
  await expect(page.getByTestId("member-spending-more")).toContainText("0円");
});

test("5人以下のグループは全員を表示する", async ({ page }) => {
  await setup(page, 4);

  await expect(items(page)).toHaveCount(5);
  await expect(page.getByTestId("member-spending-more")).toHaveCount(0);
});

test("残りの表示から一覧を開くと、全員の金額と月の合計が分かる", async ({ page, browser }) => {
  const { groupId, users } = await setup(page, 19);
  const longName = "とても長いニックネーム".repeat(4) + "のひと番";
  await prisma.user.update({ where: { id: users[0].id }, data: { displayName: longName } });

  await page.getByTestId("member-spending-more").click();
  await page.waitForURL(`/months/${thisMonth}/members`);
  await expect(items(page)).toHaveCount(20);
  await expect(page.getByTestId("member-list-total")).toContainText("19,000円");
  await expect(items(page).filter({ hasText: longName })).toContainText("100円");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  // 開いたままでも、他の人の支出が反映される
  await prisma.expenseRecord.create({
    data: {
      groupId,
      amount: 1000,
      title: "追加",
      spentOn: `${thisMonth}-06`,
      paymentMethod: "CASH",
      paidById: users[0].id,
      createdById: users[0].id,
    },
  });
  await expect(page.getByTestId("member-list-total")).toContainText("20,000円", { timeout: 10_000 });

  await page.getByTestId("member-list-back").click();
  await page.waitForURL(`/months/${thisMonth}`);

  const outsider = await (await browser.newContext()).newPage();
  await signupAndLogin(outsider, uniqueLoginId("outs"), "部外者");
  const res = await outsider.request.get(`/api/groups/${groupId}/months/${thisMonth}`);
  expect(res.status()).toBe(403);
});
