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
