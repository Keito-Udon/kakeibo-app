import { router } from "expo-router";
import { useState } from "react";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { Field } from "../components/field";
import { RecoveryCodePanel } from "../components/recovery-code-panel";
import { Screen } from "../components/screen";
import { session } from "../src/app-context";
import { useSubmit } from "../src/use-submit";

export default function ResetPasswordScreen() {
  const [loginId, setLoginId] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [newCode, setNewCode] = useState<string | null>(null);
  const { run, busy, error } = useSubmit();
  const submit = () =>
    void run(async () => setNewCode(await session.resetPassword(loginId, code, password)));

  if (newCode) {
    return (
      <Screen title="新しい復旧コード" subtitle="パスワードを再設定しました">
        <RecoveryCodePanel
          code={newCode}
          confirmTitle="ログインの画面へ"
          onConfirm={() => router.back()}
        />
      </Screen>
    );
  }

  return (
    <Screen title="パスワードの再設定" subtitle="登録時に控えた復旧コードを使います">
      <Field
        label="ログインID"
        value={loginId}
        onChangeText={setLoginId}
        textContentType="username"
        autoComplete="username"
      />
      <Field
        label="復旧コード"
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
        placeholder="XXXX-XXXX-XXXX-XXXX"
      />
      <Field
        label="新しいパスワード"
        hint="8文字以上"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        // iPhoneの「強力なパスワードの自動生成」が出ると、Expo Goでは入力できないことがある
        textContentType="oneTimeCode"
      />
      <ErrorNotice error={error} onRetry={submit} />
      <Button title="再設定する" loading={busy} onPress={submit} />
      <Button title="ログインに戻る" variant="link" onPress={() => router.back()} />
    </Screen>
  );
}
