import { expect, test } from "@playwright/test";

import {
  createGroup,
  createGroupWithBudget,
  gotoForInput,
  signupAndLogin,
  uniqueLoginId,
} from "./helpers";

const documents = [
  { path: "/privacy", title: "プライバシーポリシー" },
  { path: "/terms", title: "利用規約" },
];

test("ログインしていなくても文書を読め、運営者と問い合わせ先と更新日が分かる", async ({ page }) => {
  for (const { path, title } of documents) {
    await page.goto(path);
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.getByTestId("legal-operator")).toContainText("udon");
    await expect(page.getByTestId("legal-contact")).toContainText("m.keitoudon@gmail.com");
    await expect(page.getByTestId("legal-updated")).toContainText("2026年12月26日");
  }
});

test("登録画面とメニューから文書を開ける", async ({ page }) => {
  for (const { path, title } of documents) {
    await page.goto("/signup");
    await expect(page.getByText(/同意したことになります/)).toBeVisible();
    await page.getByRole("link", { name: title }).click();
    await expect(page).toHaveURL(path);
  }

  await signupAndLogin(page, uniqueLoginId("legal"), "はなこ");
  await createGroupWithBudget(page, "規約テスト", 20000);
  for (const { path, title } of documents) {
    await page.getByTestId("header-menu-button").click();
    await page.getByRole("link", { name: title }).click();
    await expect(page).toHaveURL(path);
    await page.goBack();
  }
});

test("上限を超えるグループ名と金額は、理由を表示して断る", async ({ page }) => {
  await signupAndLogin(page, uniqueLoginId("limit"), "はなこ");

  await createGroup(page, "あ".repeat(11));
  await expect(page.getByText("グループ名は1〜10文字にしてください")).toBeVisible();

  await createGroup(page, "あ".repeat(10));
  await page.waitForURL(/\/budget$/);
  await page.getByTestId("budget-form-amount").fill("50000001");
  await page.getByTestId("budget-form-submit").click();
  await expect(page.getByText(/50,000,000円以下/)).toBeVisible();

  await page.getByTestId("budget-form-amount").fill("50000000");
  await page.getByTestId("budget-form-submit").click();
  await page.waitForURL(/\/months\/\d{4}-\d{2}$/);

  await gotoForInput(page, "/expenses/new");
  await page.getByTestId("expense-form-amount").fill("50000001");
  await page.getByTestId("expense-form-title").fill("大きな買い物");
  await page.getByTestId("expense-form-submit").click();
  await expect(page.getByText(/50,000,000円以下/)).toBeVisible();
});

test("タブの名前は共有家計簿で、ページの言語は日本語", async ({ page }) => {
  for (const path of ["/signup", "/login", "/privacy"]) {
    await page.goto(path);
    await expect(page).toHaveTitle("共有家計簿");
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  }
});
