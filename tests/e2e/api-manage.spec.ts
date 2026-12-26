import { expect, test, type APIRequestContext } from "@playwright/test";

import { todayJst } from "../../lib/date";
import { appSignup, expectError } from "./api-helpers";
import { PASSWORD } from "./helpers";

async function setup(request: APIRequestContext) {
  const admin = await appSignup(request, "apim", "管理者");
  const member = await appSignup(request, "apin", "一般");
  const { groupId } = await (
    await request.post("/api/v1/groups", { headers: admin.headers, data: { name: "管理の家" } })
  ).json();
  const base = `/api/v1/groups/${groupId}`;
  const id = async (headers: { Authorization: string }) =>
    (await (await request.get("/api/v1/me", { headers })).json()).id as string;
  const invite = async () =>
    (await (await request.post(`${base}/invite`, { headers: admin.headers, data: {} })).json())
      .token as string;
  const join = async (token: string) =>
    request.post(`/api/v1/invites/${token}/accept`, { headers: member.headers });
  return {
    admin,
    member,
    groupId,
    base,
    adminId: await id(admin.headers),
    memberId: await id(member.headers),
    invite,
    join,
  };
}

test("招待して参加し、役割の変更、除外、退出ができる", async ({ request }) => {
  const { admin, member, groupId, base, adminId, memberId, invite, join } = await setup(request);

  const token = await invite();
  const info = await request.get(`/api/v1/invites/${token}`);
  expect(await info.json()).toEqual({ groupName: "管理の家", isMember: false, isFull: false });
  expect((await join(token)).status()).toBe(200);
  const current = await (await request.get(`${base}/invite`, { headers: member.headers })).json();
  expect(current.invite.token).toBe(token);

  // 一般のメンバーは、管理者の操作と他の人の記録の変更ができない
  const { id: expenseId } = await (
    await request.post(`${base}/expenses`, {
      headers: admin.headers,
      data: {
        amount: 100,
        title: "お茶",
        paidById: adminId,
        paymentMethod: "CASH",
        spentOn: todayJst(),
      },
    })
  ).json();
  const asMember = { headers: member.headers };
  await expectError(
    await request.patch(`${base}/expenses/${expenseId}`, { ...asMember, data: { amount: 1 } }),
    403,
    "forbidden",
  );
  await expectError(await request.delete(`${base}/members/${adminId}`, asMember), 403, "forbidden");
  await expectError(
    await request.patch(base, { ...asMember, data: { useBudget: false } }),
    403,
    "forbidden",
  );
  await expectError(await request.delete(`${base}/invite`, asMember), 403, "forbidden");

  const asAdmin = { headers: admin.headers };
  await expectError(
    await request.patch(`${base}/members/${adminId}`, { ...asAdmin, data: { role: "MEMBER" } }),
    409,
    "member_rule",
  );
  expect((await request.patch(base, { ...asAdmin, data: { useBudget: false } })).status()).toBe(200);
  const role = await request.patch(`${base}/members/${memberId}`, {
    ...asAdmin,
    data: { role: "ADMIN" },
  });
  expect(role.status()).toBe(204);
  const list = await (await request.get(`${base}/members`, asAdmin)).json();
  expect(list.members).toEqual([
    { userId: adminId, displayName: "管理者", role: "ADMIN" },
    { userId: memberId, displayName: "一般", role: "ADMIN" },
  ]);

  // 除外すると見られなくなり、前のリンクは使えない
  expect((await request.delete(`${base}/members/${memberId}`, asAdmin)).status()).toBe(204);
  await expectError(await request.get(base, asMember), 403, "not_member");
  await expectError(await join(token), 404, "not_found");

  const next = await invite();
  expect((await (await join(next)).json()).groupId).toBe(groupId);
  expect((await request.delete(`${base}/members/${memberId}`, asMember)).status()).toBe(204);

  expect((await request.delete(`${base}/invite`, asAdmin)).status()).toBe(204);
  await expectError(await request.get(`/api/v1/invites/${next}`), 404, "not_found");

  await expectError(
    await request.delete(`${base}/members/${adminId}`, asAdmin),
    409,
    "member_rule",
  );
  const last = await request.delete(`${base}/members/${adminId}?confirmDelete=true`, asAdmin);
  expect(last.status()).toBe(204);
  expect((await (await request.get("/api/v1/groups", asAdmin)).json()).groups).toEqual([]);
});

test("復旧コードの作り直しと、アカウントの削除ができる", async ({ request }) => {
  const { admin } = await setup(request);
  const headers = admin.headers;

  await expectError(
    await request.post("/api/v1/me/recovery-code", { headers, data: { password: "wrong-pass" } }),
    403,
    "wrong_password",
  );
  const code = await request.post("/api/v1/me/recovery-code", {
    headers,
    data: { password: PASSWORD },
  });
  expect((await code.json()).recoveryCode).not.toBe(admin.recoveryCode);

  const preview = await (await request.get("/api/v1/me/deletion-preview", { headers })).json();
  expect(preview.groups).toMatchObject([{ name: "管理の家" }]);

  await expectError(
    await request.delete("/api/v1/me", { headers, data: { password: "wrong-pass" } }),
    403,
    "wrong_password",
  );
  const deleted = await request.delete("/api/v1/me", { headers, data: { password: PASSWORD } });
  expect(deleted.status()).toBe(204);
  await expectError(await request.get("/api/v1/me", { headers }), 401, "unauthorized");
  await expectError(
    await request.post("/api/v1/auth/refresh", { data: { refreshToken: admin.refreshToken } }),
    401,
    "unauthorized",
  );
});
