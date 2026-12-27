import { router } from "expo-router";
import { useState } from "react";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { Field } from "../components/field";
import { RecoveryCodePanel } from "../components/recovery-code-panel";
import { Screen } from "../components/screen";
import { reissueRecoveryCode } from "../src/account/api";
import { client } from "../src/app-context";
import { useSubmit } from "../src/use-submit";

export default function RecoveryCodeNewScreen() {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const { run, busy, error } = useSubmit();
  const submit = () =>
    void run(async () => setCode(await reissueRecoveryCode(client, password)));

  if (code) {
    return (
      <Screen title="新しい復旧コード" subtitle="前のコードは使えなくなりました">
        <RecoveryCodePanel code={code} confirmTitle="カレンダーに戻る" onConfirm={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen title="復旧コードの作り直し" subtitle="作り直すと、前のコードは使えなくなります">
      <Field
        label="パスワード"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        textContentType="password"
      />
      <ErrorNotice error={error} onRetry={submit} />
      <Button title="作り直す" loading={busy} onPress={submit} />
      <Button title="戻る" variant="link" onPress={() => router.back()} />
    </Screen>
  );
}
