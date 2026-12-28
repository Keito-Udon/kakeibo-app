import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { Field } from "../components/field";
import { Screen } from "../components/screen";
import { colors, useAccent } from "../components/theme";
import { client } from "../src/app-context";
import { createGroup } from "../src/groups/api";
import { useSubmit } from "../src/use-submit";

export default function GroupNewScreen() {
  const accent = useAccent();
  const [name, setName] = useState("");
  const [useBudget, setUseBudget] = useState(true);
  const { run, busy, error } = useSubmit();
  const submit = () =>
    void run(async () => {
      await createGroup(client, name, useBudget);
      router.back();
    });

  return (
    <Screen title="グループを作成" subtitle="作ったグループの管理者になります">
      <Field
        label="グループ名"
        hint="10文字以内"
        value={name}
        onChangeText={setName}
        placeholder="〇〇家"
      />
      <View style={styles.row}>
        <Switch
          value={useBudget}
          onValueChange={setUseBudget}
          accessibilityLabel="月の予算を使う"
          trackColor={{ true: accent }}
        />
        <Text style={styles.label}>月の予算を使う</Text>
      </View>
      <ErrorNotice error={error} onRetry={submit} />
      <Button title="作成する" loading={busy} onPress={submit} />
      <Button title="戻る" variant="link" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  label: { flexShrink: 1, fontSize: 16, color: colors.text },
});
