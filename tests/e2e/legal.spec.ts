import { expect, test } from "@playwright/test";

import { createGroupWithBudget, signupAndLogin, uniqueLoginId } from "./helpers";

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
