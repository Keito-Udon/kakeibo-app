import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Share, StyleSheet, Text } from "react-native";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { Screen } from "../components/screen";
import { colors, useAccent } from "../components/theme";
import { client } from "../src/app-context";
import {
  getInvite,
  type Group,
  type Invite,
  issueInvite,
  loadHome,
  revokeInvite,
} from "../src/groups/api";
import { useSubmit } from "../src/use-submit";

type Loaded = { group: Group | null; invite: Invite | null };

export default function InviteScreen() {
  const accent = useAccent();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const [data, setData] = useState<Loaded | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const { run, busy, error } = useSubmit();

  const load = () =>
    void run(async () => {
      const { groups } = await loadHome(client);
      const group = groups.find(({ id }) => id === groupId) ?? null;
      setData({ group, invite: group ? await getInvite(client, group.id) : null });
    });

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const group = data?.group;
  const url = data?.invite?.inviteUrl;

  const issue = (reissue: boolean) =>
    void run(async () => {
      const invite = await issueInvite(client, groupId, reissue);
      setData((current) => current && { ...current, invite });
    });

  const revoke = () =>
    void run(async () => {
      await revokeInvite(client, groupId);
      setData((current) => current && { ...current, invite: null });
    });

  const confirm = (title: string, message: string, action: () => void) =>
    Alert.alert(title, message, [
      { text: "やめる", style: "cancel" },
      { text: "実行する", style: "destructive", onPress: action },
    ]);

  return (
    <Screen title={group ? `「${group.name}」に招待` : "招待"}>
      {busy && !data ? <ActivityIndicator color={accent} /> : null}
      {data && !group ? (
        <Text style={styles.note}>このグループのメンバーではありません。</Text>
      ) : null}
      <ErrorNotice error={error} onRetry={load} />
      {group ? (
        <Text style={styles.note}>
          招待リンクを受け取った人は、このグループに参加できます。期限はありません。
        </Text>
      ) : null}
      {group && !url ? (
        <Button title="招待リンクを発行" loading={busy} onPress={() => issue(false)} />
      ) : null}
      {group && url ? (
        <>
          <Text style={styles.url} selectable>
            {url}
          </Text>
          <Button
            title="共有"
            onPress={() => void Share.share({ message: `「${group.name}」への招待です\n${url}` })}
          />
          <Button
            title={copiedUrl === url ? "コピーしました" : "コピー"}
            variant="secondary"
            onPress={() => void Clipboard.setStringAsync(url).then(() => setCopiedUrl(url))}
          />
          {group.role === "ADMIN" ? (
            <>
              <Button
                title="発行し直す"
                variant="secondary"
                disabled={busy}
                onPress={() =>
                  confirm("発行し直しますか？", "今のリンクは使えなくなります。", () => issue(true))
                }
              />
              <Button
                title="無効にする"
                variant="secondary"
                disabled={busy}
                onPress={() =>
                  confirm(
                    "このリンクを無効にしますか？",
                    "このリンクでは参加できなくなります。",
                    revoke,
                  )
                }
              />
            </>
          ) : null}
        </>
      ) : null}
      <Button title="戻る" variant="link" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 14, color: colors.muted, textAlign: "center" },
  url: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.surface,
    fontSize: 14,
    color: colors.text,
  },
});
