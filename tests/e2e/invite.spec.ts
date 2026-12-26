import { test, expect, type Browser, type Page } from "@playwright/test";

import { currentYearMonthJst } from "../../lib/date";
import {
  acceptInvite,
  createGroupWithBudget,
  gotoForInput,
  groupIdOnCalendar,
  PASSWORD,
  signupAndLogin,
  uniqueLoginId,
} from "./helpers";

// 011: 招待リンクの管理

const thisMonth = currentYearMonthJst();

const newPage = async (browser: Browser) => (await browser.newContext()).newPage();

async function setup(browser: Browser) {
  const owner = await newPage(browser);
  await signupAndLogin(owner, uniqueLoginId("host"), "招く人");
  await createGroupWithBudget(owner, "招待の家", 10000);
  const groupId = await groupIdOnCalendar(owner);
  const invite = await (await owner.request.post(`/api/groups/${groupId}/invite`)).json();
  return { owner, groupId, invitePath: new URL(invite.inviteUrl).pathname };
}

async function fillLogin(page: Page, loginId: string) {
  await page.getByTestId("login-loginid").fill(loginId);
  await page.getByTestId("login-password").fill(PASSWORD);
  await page.getByTestId("login-submit").click();
}

test("未ログインでも、登録して招待の画面に戻り、参加できる", async ({ browser }) => {
  const { invitePath } = await setup(browser);
  const guest = await newPage(browser);

  await gotoForInput(guest, invitePath);
  await expect(guest.getByTestId("invite-group-name")).toContainText("招待の家");
  await guest.getByTestId("invite-signup").click();
  await guest.waitForURL(/\/signup\?next=/);
  await guest.waitForLoadState("networkidle");
  await guest.getByTestId("signup-displayname").fill("新しい人");
  await guest.getByTestId("signup-loginid").fill(uniqueLoginId("guest"));
  await guest.getByTestId("signup-password").fill(PASSWORD);
  await guest.getByTestId("signup-submit").click();
  await guest.getByTestId("recovery-continue").click();

  await guest.waitForURL(invitePath);
  await guest.getByTestId("invite-join").click();
  await guest.waitForURL(`/months/${thisMonth}`);
  await expect(guest.getByTestId("calendar-group-name")).toHaveText("招待の家");

  // 参加済みの人が開くと、そのまま進める
  await gotoForInput(guest, invitePath);
  await expect(guest.getByTestId("invite-join")).toHaveCount(0);
  await guest.getByTestId("invite-open").click();
  await guest.waitForURL(`/months/${thisMonth}`);
});

test("ログインして招待の画面に戻り、参加しないこともできる", async ({ browser }) => {
  const { invitePath } = await setup(browser);
  const loginId = uniqueLoginId("later");
  const account = await newPage(browser);
  await signupAndLogin(account, loginId, "後で来る人");

  const guest = await newPage(browser);
  await gotoForInput(guest, invitePath);
  await guest.getByTestId("invite-login").click();
  await guest.waitForURL(/\/login\?next=/);
  await guest.waitForLoadState("networkidle");
  await fillLogin(guest, loginId);
  await guest.waitForURL(invitePath);

  await guest.getByTestId("invite-decline").click();
  await guest.waitForURL("/groups/new");
  await acceptInvite(guest, invitePath);
  await guest.waitForURL(`/months/${thisMonth}`);
});

test("使えないリンクは理由を表示し、next で外部には移れない", async ({ browser }) => {
  const page = await newPage(browser);
  await page.goto("/invite/00000000-0000-0000-0000-000000000000");
  await expect(page.getByTestId("invite-error")).toContainText("この招待リンクは使えません");
  await expect(page.getByTestId("invite-group-name")).toHaveCount(0);

  const loginId = uniqueLoginId("next");
  await signupAndLogin(await newPage(browser), loginId, "移動の確認");
  await gotoForInput(page, `/login?next=${encodeURIComponent("https://example.com/")}`);
  await fillLogin(page, loginId);
  await page.waitForURL("/groups/new");
});
