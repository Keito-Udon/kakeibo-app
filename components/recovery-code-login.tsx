"use client";

import { useActionState } from "react";

import { loginAction } from "@/app/(auth)/login/actions";
import { RecoveryCodePanel } from "@/components/recovery-code-panel";
import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/message";

// 登録・再設定の直後: コードを控えたら、そのままログインする
export function RecoveryCodeLogin({
  recoveryCode,
  loginId,
  password,
  next = "/",
}: {
  recoveryCode: string;
  loginId: string;
  password: string;
  next?: string; // ログイン後の移動先（招待の画面）
}) {
  const [error, formAction, pending] = useActionState(loginAction, null);

  return (
    <RecoveryCodePanel recoveryCode={recoveryCode}>
      <form action={formAction} className="flex flex-col gap-3">
        <input type="hidden" name="loginId" value={loginId} />
        <input type="hidden" name="password" value={password} />
        <input type="hidden" name="next" value={next} />
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <Button data-testid="recovery-continue" type="submit" loading={pending}>
          控えました
        </Button>
      </form>
    </RecoveryCodePanel>
  );
}
