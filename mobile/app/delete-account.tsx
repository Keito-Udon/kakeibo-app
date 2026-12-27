import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text } from "react-native";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { Field } from "../components/field";
import { Screen } from "../components/screen";
import { colors, useAccent } from "../components/theme";
import { loadDeletionPreview } from "../src/account/api";
import { client, session } from "../src/app-context";
import { useSubmit } from "../src/use-submit";

export default function DeleteAccountScreen() {
  const accent = useAccent();
  const [groups, setGroups] = useState<{ id: string; name: string }[] | null>(null);
  const [password, setPassword] = useState("");
  const loading = useSubmit();
  const { run, busy, error } = useSubmit();

  const load = () => void loading.run(async () => setGroups(await loadDeletionPreview(client)));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () => void run(() => session.deleteAccount(password));

  const confirm = () =>
    Alert.alert("アカウントを削除しますか？", "元に戻せません。", [
      { text: "やめる", style: "cancel" },
      { text: "削除する", style: "destructive", onPress: submit },
    ]);

  return (
    <Screen title="アカウントの削除" top>
      <Button title="戻る" variant="link" onPress={() => router.back()} />
      <Text style={styles.text}>
        削除されるもの: ログインID、パスワード、復旧コード、ニックネーム、グループの所属。
        {"\n\n"}
        残るもの: 他にメンバーがいるグループの支出、入金、予算。名前は「退会したユーザー」になります。
        {"\n\n"}
        削除すると元に戻せません。
      </Text>
      <ErrorNotice error={loading.error} onRetry={load} />
      {!groups && !loading.error ? <ActivityIndicator color={accent} /> : null}
      {groups && groups.length > 0 ? (
        <Text style={styles.warning}>
          次のグループは他にメンバーがいないため、記録ごと消えます:
          {groups.map((g) => `\n・${g.name}`).join("")}
        </Text>
      ) : null}
      {groups ? (
        <>
          <Field
            label="パスワード"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            textContentType="password"
          />
          <ErrorNotice error={error} onRetry={submit} />
          <Button title="アカウントを削除する" loading={busy} onPress={confirm} />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  warning: { fontSize: 15, lineHeight: 22, color: colors.danger },
});
