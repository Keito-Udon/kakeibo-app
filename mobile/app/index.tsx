import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { LegalLinks } from "../components/legal-links";
import { Screen } from "../components/screen";
import { colors } from "../components/theme";
import { client, session } from "../src/app-context";
import { type Home, loadHome, selectGroup } from "../src/groups/api";
import { useSubmit } from "../src/use-submit";

// 仮のホーム。017でカレンダーに置き換える
export default function HomeScreen() {
  const [home, setHome] = useState<Home | null>(null);
  const { run, busy, error } = useSubmit();

  const reload = () => void run(async () => setHome(await loadHome(client)));

  // 切り替えに失敗しても、読み直して今の所属を表示する
  const switchTo = (groupId: string) =>
    void run(async () => {
      try {
        await selectGroup(client, groupId);
      } finally {
        setHome(await loadHome(client));
      }
    });

  // 作成や参加の画面から戻った時も、読み直す
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  return (
    <Screen title="ホーム">
      {home ? (
        <View style={styles.card}>
          <Text style={styles.name}>{home.displayName}さん</Text>
          <Text style={styles.group}>
            {home.current
              ? `グループ: ${home.current.name}`
              : "グループにまだ参加していません。作成するか、招待リンクで参加してください。"}
          </Text>
        </View>
      ) : null}
      {busy && !home ? <ActivityIndicator color={colors.primary} /> : null}
      <ErrorNotice error={error} onRetry={reload} />
      {home?.current ? (
        <Button
          title="招待する"
          onPress={() =>
            router.push({ pathname: "/invite", params: { groupId: home.current!.id } })
          }
        />
      ) : null}
      {home && home.groups.length > 1 ? (
        <View style={styles.switcher}>
          <Text style={styles.heading}>グループの切り替え</Text>
          {home.groups.map((group) => (
            <Button
              key={group.id}
              title={group.id === home.current?.id ? `✓ ${group.name}` : group.name}
              variant="secondary"
              disabled={busy || group.id === home.current?.id}
              onPress={() => switchTo(group.id)}
            />
          ))}
        </View>
      ) : null}
      {home ? (
        <>
          <Button
            title="グループを作成"
            variant={home.current ? "secondary" : "primary"}
            onPress={() => router.push("/group-new")}
          />
          <Button
            title="招待リンクで参加"
            variant="secondary"
            onPress={() => router.push("/group-join")}
          />
        </>
      ) : null}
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
  switcher: { gap: 8 },
  heading: { fontSize: 14, fontWeight: "600", color: colors.text },
});
