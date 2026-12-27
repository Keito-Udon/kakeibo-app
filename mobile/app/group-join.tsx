import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { Field } from "../components/field";
import { Screen } from "../components/screen";
import { colors } from "../components/theme";
import { client } from "../src/app-context";
import { InputError } from "../src/auth/session";
import {
  type InvitePreview,
  joinGroup,
  previewInvite,
  UNUSABLE_INVITE,
} from "../src/groups/api";
import { parseInviteToken } from "../src/groups/invite-link";
import { useSubmit } from "../src/use-submit";

type Found = InvitePreview & { token: string };

export default function GroupJoinScreen() {
  const [text, setText] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const { run, busy, error } = useSubmit();

  const check = () =>
    void run(async () => {
      const token = parseInviteToken(text);
      if (!token) throw new InputError(UNUSABLE_INVITE);
      setFound({ token, ...(await previewInvite(client, token)) });
    });

  // すでに参加している場合も、参加の操作でそのグループが選ばれる
  const join = (token: string) =>
    void run(async () => {
      await joinGroup(client, token);
      router.back();
    });

  return (
    <Screen title="招待リンクで参加" subtitle="受け取ったリンクを貼り付けてください">
      <Field
        label="招待リンク"
        value={text}
        onChangeText={(value) => {
          setText(value);
          setFound(null);
        }}
      />
      <ErrorNotice error={error} onRetry={found ? () => join(found.token) : check} />
      {found ? (
        <>
          <Text style={styles.name}>「{found.groupName}」</Text>
          {found.isMember ? (
            <Text style={styles.note}>すでに参加しています。</Text>
          ) : found.isFull ? (
            <Text style={styles.note}>このグループは満員です。</Text>
          ) : null}
          {found.isFull ? null : (
            <Button
              title={found.isMember ? "このグループを表示" : "参加する"}
              loading={busy}
              onPress={() => join(found.token)}
            />
          )}
        </>
      ) : (
        <Button title="確認" loading={busy} onPress={check} />
      )}
      <Button title="戻る" variant="link" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 20, fontWeight: "bold", color: colors.text, textAlign: "center" },
  note: { fontSize: 14, color: colors.muted, textAlign: "center" },
});
