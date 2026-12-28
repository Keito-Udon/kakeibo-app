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
    await expect(page.getByTestId("legal-updated")).toContainText("2026年12月27日");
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

test("タブの名前はさいふの輪で、ページの言語は日本語", async ({ page }) => {
  for (const path of ["/signup", "/login", "/privacy"]) {
    await page.goto(path);
    await expect(page).toHaveTitle("さいふの輪");
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
  }
});

// 025 FR-001〜005
test("ポリシーで、情報の扱いと請求の方法が分かる", async ({ page }) => {
  await page.goto("/privacy");
  for (const name of [
    "端末に保存する情報",
    "安全のための対策",
    "開示などの請求",
    "運営者と苦情の窓口",
  ]) {
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  }
  for (const text of [
    "招待リンクに期限はありません",
    "同じ水準の保護を求めます",
    "情報の利用への同意を取り下げる場合は、アカウントを削除してください",
    "手数料はかかりません",
    "氏名と住所は、請求があれば遅滞なくお答えします",
    "入力した文章を残しません",
  ]) {
    await expect(page.getByRole("main")).toContainText(text);
  }
});

// 025 FR-006
test("メニューから運営者あてのメールを作れる", async ({ page }) => {
  const mailto = `mailto:m.keitoudon@gmail.com?subject=${encodeURIComponent("さいふの輪 問い合わせ・通報")}`;
  await signupAndLogin(page, uniqueLoginId("contact"), "はなこ");

  // グループがない利用者
  const noGroup = page.getByTestId("groups-new-contact");
  await expect(noGroup).toHaveAttribute("href", mailto);
  await expect(noGroup).toContainText("m.keitoudon@gmail.com");

  await createGroupWithBudget(page, "通報テスト", 20000);
  await page.getByTestId("header-menu-button").click();
  const item = page.getByTestId("header-menu-contact");
  await expect(item).toHaveAttribute("href", mailto);
  await expect(item).toContainText("問い合わせ・通報");
  await expect(item).toContainText("m.keitoudon@gmail.com");
});
