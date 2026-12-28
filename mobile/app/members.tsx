import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Switch, Text, View } from "react-native";

import { Button } from "../components/button";
import { ErrorNotice } from "../components/error-notice";
import { Screen } from "../components/screen";
import { colors, useAccent } from "../components/theme";
import {
  leaveGroup,
  loadMembers,
  type Member,
  removeMember,
  setRole,
  setUseBudget,
} from "../src/account/api";
import { roleAction } from "../src/account/roles";
import { ApiError } from "../src/api/client";
import { client } from "../src/app-context";
import { useRefresh } from "../src/use-refresh";
import { useSubmit } from "../src/use-submit";

export default function MembersScreen() {
  const accent = useAccent();
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const loaded = useRefresh(groupId, () => loadMembers(client, groupId));
  const { run, busy, error } = useSubmit();
  const [notice, setNotice] = useState("");

  // 抜けた後は、前の一覧を出さない
  const gone = loaded.error instanceof ApiError && loaded.error.code === "not_member";
  const data = gone ? undefined : loaded.data;
  const isAdmin = data?.group.role === "ADMIN";
  const alone = data?.members.length === 1;

  // 断られた場合も読み直して、今の役割と一覧を表示する（018 research.md #4）
  const change = (action: () => Promise<void>, done = "") =>
    void run(async () => {
      setNotice("");
      try {
        await action();
        setNotice(done);
      } finally {
        loaded.reload();
      }
    });

  const confirm = (title: string, message: string, label: string, action: () => void) =>
    Alert.alert(title, message, [
      { text: "やめる", style: "cancel" },
      { text: label, style: "destructive", onPress: action },
    ]);

  const leave = () =>
    confirm(
      "このグループから退出しますか？",
      alone
        ? "他にメンバーがいないため、グループは支出や入金の記録ごと消えます。元に戻せません。"
        : "あなたの支出と入金の記録は残ります。",
      "退出する",
      () =>
        void run(async () => {
          await leaveGroup(client, groupId, data!.myId, alone);
          router.dismissAll(); // カレンダーに戻る
        }),
    );

  const changeRole = (member: Member, next: Member["role"]) =>
    confirm(
      `${member.displayName}さんを${next === "ADMIN" ? "管理者にしますか？" : "一般に戻しますか？"}`,
      "管理者は、メンバーの管理と、他の人の記録の編集ができます。",
      "変える",
      () => change(() => setRole(client, groupId, member.userId, next)),
    );

  const remove = (member: Member) =>
    confirm(
      `${member.displayName}さんを除外しますか？`,
      "記録は残ります。今の招待リンクは使えなくなります。",
      "除外する",
      () =>
        change(
          () => removeMember(client, groupId, member.userId),
          "除外しました。招待リンクは無効になりました。必要な場合は発行し直してください。",
        ),
    );

  return (
    <Screen title={data ? `「${data.group.name}」のメンバー` : "メンバー"} top>
      <Button title="戻る" variant="link" onPress={() => router.back()} />
      <ErrorNotice error={error} />
      <ErrorNotice error={loaded.error} onRetry={loaded.reload} stale={Boolean(data)} />
      {!data && !loaded.error ? <ActivityIndicator color={accent} /> : null}
      {notice ? <Text style={[styles.notice, { color: accent }]}>{notice}</Text> : null}
      {data?.members.map((member) => {
        const isSelf = member.userId === data.myId;
        const next = roleAction(isAdmin, member.role, isSelf); // 027: 自分の役割は変えられない
        return (
          <View key={member.userId} style={styles.item}>
            <Text style={styles.name}>
              {member.displayName}
              {isSelf ? "(自分)" : ""}
              {member.role === "ADMIN" ? "・管理者" : ""}
            </Text>
            {next ? (
              <View style={styles.actions}>
                <Button
                  title={next === "MEMBER" ? "一般に戻す" : "管理者にする"}
                  variant="link"
                  disabled={busy}
                  onPress={() => changeRole(member, next)}
                />
                <Button title="除外" variant="link" disabled={busy} onPress={() => remove(member)} />
              </View>
            ) : null}
          </View>
        );
      })}
      {isAdmin && alone ? <Text style={styles.hint}>他のメンバーが参加すると、管理者に指定できます</Text> : null}
      {data && isAdmin ? (
        <View style={styles.budget}>
          <Switch
            value={data.group.useBudget}
            disabled={busy}
            onValueChange={(value) => change(() => setUseBudget(client, groupId, value))}
            accessibilityLabel="月の予算を使う"
            trackColor={{ true: accent }}
          />
          <Text style={styles.name}>月の予算を使う</Text>
        </View>
      ) : null}
      {data ? (
        <Button title="このグループから退出" variant="secondary" disabled={busy} onPress={leave} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  notice: { fontSize: 14 },
  item: { backgroundColor: colors.surface, borderRadius: 10, padding: 12, gap: 4 },
  name: { flexShrink: 1, fontSize: 16, color: colors.text },
  hint: { fontSize: 14, color: colors.muted },
  actions: { flexDirection: "row", flexWrap: "wrap", columnGap: 24 },
  budget: { flexDirection: "row", alignItems: "center", gap: 12 },
});
