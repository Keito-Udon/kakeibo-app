import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { LegalLinks } from "../components/legal-links";
import { Screen } from "../components/screen";
import { colors } from "../components/theme";
import { client, session } from "../src/app-context";
import { useSubmit } from "../src/use-submit";

type Me = { displayName: string; selectedGroupId: string | null };
type Group = { id: string; name: string };
type Home = { displayName: string; groupName: string | null };

// 仮のホーム。016でカレンダーに置き換える
export default function HomeScreen() {
  const [home, setHome] = useState<Home | null>(null);
  const { run, busy, error } = useSubmit();

  const load = useCallback(async () => {
    const [me, { groups }] = await Promise.all([
      client.request<Me>("GET", "/me"),
      client.request<{ groups: Group[] }>("GET", "/groups"),
    ]);
    // Web版と同じく、選んでいなければ参加が最も早いグループを出す
    const group = groups.find(({ id }) => id === me.selectedGroupId) ?? groups[0];
    setHome({ displayName: me.displayName, groupName: group?.name ?? null });
  }, []);

  const reload = () => void run(load);

  // 最初の1回だけ読み込む
  useEffect(() => {
    void run(load);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen title="ホーム">
      {home ? (
        <View style={styles.card}>
          <Text style={styles.name}>{home.displayName}さん</Text>
          <Text style={styles.group}>
            {home.groupName
              ? `グループ: ${home.groupName}`
              : "グループにまだ参加していません(作成はWeb版で行えます)"}
          </Text>
        </View>
      ) : null}
      {busy && !home ? <ActivityIndicator color={colors.primary} /> : null}
      <ErrorNotice error={error} onRetry={reload} />
      <Button title="再読み込み" variant="secondary" loading={busy} onPress={reload} />
      <Button title="ログアウト" variant="link" onPress={() => void session.logout()} />
      <LegalLinks />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 10, padding: 16, gap: 8 },
  name: { fontSize: 20, fontWeight: "bold", color: colors.text },
  group: { fontSize: 16, color: colors.muted },
});
