import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { Field } from "../components/field";
import { LegalLinks } from "../components/legal-links";
import { Screen } from "../components/screen";
import { colors } from "../components/theme";
import { session } from "../src/app-context";
import { useSubmit } from "../src/use-submit";

export default function SignupScreen() {
  const [displayName, setDisplayName] = useState("");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const { run, busy, error } = useSubmit();
  const submit = () => void run(() => session.signup(displayName, loginId, password));

  return (
    <Screen title="アカウント作成" subtitle="グループで使う共有家計簿をはじめましょう">
      <Field
        label="ニックネーム"
        value={displayName}
        onChangeText={setDisplayName}
        placeholder="はなこ"
      />
      <Field
        label="ログインID"
        hint="半角の英数字と_と@で4〜20文字"
        value={loginId}
        onChangeText={setLoginId}
        textContentType="username"
        autoComplete="username-new"
      />
      <Field
        label="パスワード"
        hint="8文字以上"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        // iPhoneの「強力なパスワードの自動生成」が出ると、Expo Goでは入力できないことがある
        textContentType="oneTimeCode"
      />
      <ErrorNotice error={error} onRetry={submit} />
      <Text style={styles.consent}>
        アカウントを作成すると、利用規約とプライバシーポリシーに同意したことになります。
      </Text>
      <LegalLinks />
      <Button title="アカウントを作成する" loading={busy} onPress={submit} />
      <Button title="ログインに戻る" variant="link" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  consent: { fontSize: 13, color: colors.muted, textAlign: "center" },
});
