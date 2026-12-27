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

export default function MenuScreen() {
  const [home, setHome] = useState<Home | null>(null);
  const { run, busy, error } = useSubmit();

  const reload = () => void run(async () => setHome(await loadHome(client)));

  // 切り替えたらカレンダーに戻る。失敗した場合は、読み直して今の所属を表示する
  const switchTo = (groupId: string) =>
    void run(async () => {
      try {
        await selectGroup(client, groupId);
      } catch (caught) {
        setHome(await loadHome(client));
        throw caught;
      }
      router.back();
    });

  // 作成や参加の画面から戻った時も、読み直す
  useFocusEffect(
    useCallback(() => {
      reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const groupId = home?.current?.id;

  return (
    <Screen title="メニュー" top>
      <Button title="カレンダーに戻る" variant="link" onPress={() => router.back()} />
      {home ? <Text style={styles.name}>{home.displayName}さん</Text> : null}
      {busy && !home ? <ActivityIndicator color={colors.primary} /> : null}
      <ErrorNotice error={error} onRetry={reload} />
      {groupId ? (
        <>
          <Button
            title="入金と財布の残高"
            variant="secondary"
            onPress={() => router.push({ pathname: "/deposits", params: { groupId } })}
          />
          <Button
            title="メンバー"
            variant="secondary"
            onPress={() => router.push({ pathname: "/members", params: { groupId } })}
          />
          <Button
            title="招待する"
            variant="secondary"
            onPress={() => router.push({ pathname: "/invite", params: { groupId } })}
          />
        </>
      ) : null}
      {home && home.groups.length > 1 ? (
        <View style={styles.switcher}>
          <Text style={styles.heading}>グループの切り替え</Text>
          {home.groups.map((group) => (
            <Button
              key={group.id}
              title={group.id === groupId ? `✓ ${group.name}` : group.name}
              variant="secondary"
              disabled={busy || group.id === groupId}
              onPress={() => switchTo(group.id)}
            />
          ))}
        </View>
      ) : null}
      {home ? (
        <>
          <Button
            title="グループを作成"
            variant="secondary"
            onPress={() => router.push("/group-new")}
          />
          <Button
            title="招待リンクで参加"
            variant="secondary"
            onPress={() => router.push("/group-join")}
          />
        </>
      ) : null}
      <Button
        title="復旧コードの作り直し"
        variant="link"
        onPress={() => router.push("/recovery-code-new")}
      />
      <Button
        title="アカウントの削除"
        variant="link"
        onPress={() => router.push("/delete-account")}
      />
      <Button title="ログアウト" variant="link" onPress={() => void session.logout()} />
      <LegalLinks />
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 18, fontWeight: "bold", color: colors.text, textAlign: "center" },
  switcher: { gap: 8 },
  heading: { fontSize: 14, fontWeight: "600", color: colors.text },
});
