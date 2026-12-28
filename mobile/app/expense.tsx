import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text } from "react-native";

import { Button } from "../components/button";
import { Choices } from "../components/choices";
import { DateField } from "../components/date-field";
import { ErrorNotice } from "../components/error-notice";
import { Field } from "../components/field";
import { Screen } from "../components/screen";
import { colors, useAccent } from "../components/theme";
import { client } from "../src/app-context";
import {
  deleteExpense,
  type Expense,
  type ExpenseDraft,
  loadExpense,
  loadPeople,
  type Member,
  payerOptions,
  saveExpense,
} from "../src/records/api";
import { todayJst } from "../src/records/dates";
import { formatYen } from "../src/records/format";
import { newRequestId } from "../src/records/request-id";
import { useSubmit } from "../src/use-submit";

type Loaded = { members: Member[]; expense: Expense | null };

export default function ExpenseScreen() {
  const accent = useAccent();
  const { groupId, id, date } = useLocalSearchParams<{
    groupId: string;
    id?: string;
    date?: string;
  }>();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [requestId] = useState(newRequestId); // 030: この画面からの送り直しは1件になる
  const [draft, setDraft] = useState<ExpenseDraft>({
    amount: "",
    title: "",
    memo: "",
    paidById: "",
    paymentMethod: "CASH",
    fundSource: "WALLET",
    spentOn: date ?? todayJst(),
  });
  const loading = useSubmit();
  const { run, busy, error } = useSubmit();

  const set = (change: Partial<ExpenseDraft>) => setDraft((d) => ({ ...d, ...change }));

  const load = () =>
    void loading.run(async () => {
      const [{ myId, members }, expense] = await Promise.all([
        loadPeople(client, groupId),
        id ? loadExpense(client, groupId, id) : null,
      ]);
      if (expense) {
        const { title, memo, paidById, paymentMethod, fundSource, spentOn } = expense;
        const amount = String(expense.amount);
        setDraft({ amount, title, memo, paidById, paymentMethod, fundSource, spentOn });
      } else {
        set({ paidById: myId });
      }
      setLoaded({ members, expense });
    });

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () =>
    void run(async () => {
      await saveExpense(client, groupId, draft, id, requestId);
      router.back();
    });

  const remove = () =>
    Alert.alert("この支出を削除しますか？", "元に戻せません。", [
      { text: "やめる", style: "cancel" },
      {
        text: "削除する",
        style: "destructive",
        onPress: () =>
          void run(async () => {
            await deleteExpense(client, groupId, id!);
            router.back();
          }),
      },
    ]);

  const readOnly = loaded?.expense?.canModify === false;

  return (
    <Screen title={id ? (readOnly ? "支出" : "支出を編集") : "支出を追加"} top>
      <Button title="戻る" variant="link" onPress={() => router.back()} />
      <ErrorNotice error={loading.error} onRetry={load} />
      {!loaded && !loading.error ? <ActivityIndicator color={accent} /> : null}
      {loaded && readOnly ? (
        <>
          <Text style={styles.note}>この支出を変えられるのは、記録した人と管理者だけです。</Text>
          <Text style={styles.value}>
            {loaded.expense!.spentOn}
            {"\n"}
            {loaded.expense!.title}: {formatYen(loaded.expense!.amount)}{"\n"}
            支払者: {loaded.expense!.paidBy.displayName}
            {"\n"}
            {loaded.expense!.paymentMethod === "CASH" ? "現金" : "モバイル決済"}・
            {loaded.expense!.fundSource === "WALLET" ? "共有の財布" : "個人の立て替え"}
            {loaded.expense!.memo ? `\n${loaded.expense!.memo}` : ""}
          </Text>
        </>
      ) : null}
      {loaded && !readOnly ? (
        <>
          <Field
            label="金額(円)"
            value={draft.amount}
            onChangeText={(amount) => set({ amount })}
            keyboardType="number-pad"
            placeholder="1500"
          />
          <Field
            label="タイトル"
            hint="50文字まで"
            value={draft.title}
            onChangeText={(title) => set({ title })}
            placeholder="スーパー"
          />
          <Field
            label="メモ(任意)"
            hint="200文字まで"
            value={draft.memo}
            onChangeText={(memo) => set({ memo })}
            multiline
          />
          <DateField label="支出日" value={draft.spentOn} onChange={(spentOn) => set({ spentOn })} />
          <Choices
            label="支払者"
            options={payerOptions(loaded.members, loaded.expense?.paidBy)}
            value={draft.paidById}
            onChange={(paidById) => set({ paidById })}
          />
          <Choices
            label="支払い方法"
            options={[
              { value: "CASH", label: "現金" },
              { value: "MOBILE", label: "モバイル決済" },
            ]}
            value={draft.paymentMethod}
            onChange={(paymentMethod) => set({ paymentMethod })}
          />
          <Choices
            label="お金の出どころ"
            options={[
              { value: "WALLET", label: "共有の財布" },
              { value: "PERSONAL", label: "個人の立て替え" },
            ]}
            value={draft.fundSource}
            onChange={(fundSource) => set({ fundSource })}
          />
          <ErrorNotice error={error} onRetry={submit} />
          <Button title="保存する" loading={busy} onPress={submit} />
          {id ? (
            <Button title="この支出を削除" variant="link" disabled={busy} onPress={remove} />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 14, color: colors.muted },
  value: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    lineHeight: 26,
    color: colors.text,
  },
});
