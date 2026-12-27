import { router } from "expo-router";
import { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { Field } from "../components/field";
import { Screen } from "../components/screen";
import { colors } from "../components/theme";
import { session, useSessionState } from "../src/app-context";
import { useSubmit } from "../src/use-submit";

export default function LoginScreen() {
  const state = useSessionState();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const { run, busy, error } = useSubmit();
  const submit = () => void run(() => session.login(loginId, password));

  return (
    <Screen
      title="ログイン"
      subtitle="グループで使う共有家計簿"
      bar={
        // マークと名前（023 FR-005）
        <View style={styles.brand}>
          <Image source={require("../assets/icon.png")} style={styles.mark} />
          <Text style={styles.name}>さいふの輪</Text>
        </View>
      }
    >
      {state.status === "signedOut" && state.reason ? (
        <Text style={styles.reason}>{state.reason}</Text>
      ) : null}
      <Field
        label="ログインID"
        value={loginId}
        onChangeText={setLoginId}
        textContentType="username"
        autoComplete="username"
      />
      <Field
        label="パスワード"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        textContentType="password"
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <ErrorNotice error={error} onRetry={submit} />
      <Button title="ログイン" loading={busy} onPress={submit} />
      <Button title="アカウントを作成" variant="secondary" onPress={() => router.push("/signup")} />
      <Button
        title="パスワードを忘れた場合"
        variant="link"
        onPress={() => router.push("/reset-password")}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: "center", gap: 8 },
  mark: { width: 88, height: 88, borderRadius: 20 },
  name: { fontSize: 28, fontWeight: "bold", color: colors.text },
  reason: { color: colors.danger, fontSize: 14, textAlign: "center" },
});
