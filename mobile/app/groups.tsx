import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { Screen } from "../components/screen";
import { useAccent } from "../components/theme";
import { client } from "../src/app-context";
import { type Home, loadHome, selectGroup } from "../src/groups/api";
import { useSubmit } from "../src/use-submit";

// 表示するグループを選ぶ（026 FR-006）
export default function GroupsScreen() {
  const accent = useAccent();
  const [home, setHome] = useState<Home | null>(null);
  const { run, busy, error } = useSubmit();
  const reload = () => void run(async () => setHome(await loadHome(client)));

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  return (
    <Screen title="グループ切り替え">
      <ErrorNotice error={error} onRetry={reload} />
      {busy && !home ? <ActivityIndicator color={accent} /> : null}
      {home?.groups.map((group) => {
        const selected = group.id === home.current?.id;
        return (
          <Button
            key={group.id}
            title={selected ? `✓ ${group.name}` : group.name}
            variant="secondary"
            disabled={busy || selected}
            onPress={() => switchTo(group.id)}
          />
        );
      })}
      <Button title="戻る" variant="link" onPress={() => router.back()} />
    </Screen>
  );
}
