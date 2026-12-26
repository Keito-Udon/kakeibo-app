"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { ErrorMessage } from "@/components/ui/message";

import { deleteAccountAction } from "./actions";

export function DeleteAccountForm() {
  const [error, formAction, pending] = useActionState(deleteAccountAction, null);

  return (
    <form className="flex flex-col gap-4" action={formAction}>
      <Field label="パスワード">
        <Input
          data-testid="delete-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>
      {error && <ErrorMessage testId="delete-error">{error}</ErrorMessage>}
      <Button data-testid="delete-submit" type="submit" loading={pending}>
        アカウントを削除する
      </Button>
    </form>
  );
}
