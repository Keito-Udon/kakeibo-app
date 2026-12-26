import { safeNextPath } from "@/lib/safe-next";

import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; deleted?: string | string[] }>;
}) {
  const { next, deleted } = await searchParams;
  return <LoginForm next={safeNextPath(next)} deleted={deleted === "1"} />;
}
