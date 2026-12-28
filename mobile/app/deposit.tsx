import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert } from "react-native";

import { Button } from "../components/button";
import { Choices } from "../components/choices";
import { DateField } from "../components/date-field";
import { ErrorNotice } from "../components/error-notice";
import { Field } from "../components/field";
import { Screen } from "../components/screen";
import { useAccent } from "../components/theme";
import { client } from "../src/app-context";
import { InputError } from "../src/auth/session";
import {
  deleteDeposit,
  type Deposit,
  type DepositDraft,
  loadDeposits,
  loadPeople,
  type Member,
  payerOptions,
  saveDeposit,
} from "../src/records/api";
import { todayJst } from "../src/records/dates";
import { newRequestId } from "../src/records/request-id";
import { useSubmit } from "../src/use-submit";

type Loaded = { members: Member[]; deposit: Deposit | null };

export default function DepositScreen() {
  const accent = useAccent();
  const { groupId, id } = useLocalSearchParams<{ groupId: string; id?: string }>();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [requestId] = useState(newRequestId); // 030: この画面からの送り直しは1件になる
  const [draft, setDraft] = useState<DepositDraft>({
    amount: "",
    paidById: "",
    depositedOn: todayJst(),
    memo: "",
  });
  const loading = useSubmit();
  const { run, busy, error } = useSubmit();

  const set = (change: Partial<DepositDraft>) => setDraft((d) => ({ ...d, ...change }));

  const load = () =>
    void loading.run(async () => {
      const [{ myId, members }, list] = await Promise.all([
        loadPeople(client, groupId),
        id ? loadDeposits(client, groupId) : null,
      ]);
      const deposit = list?.deposits.find((d) => d.id === id) ?? null;
      if (id && !deposit) throw new InputError("この入金は既に削除されています");
      if (deposit) {
        const { paidById, depositedOn, memo } = deposit;
        setDraft({ amount: String(deposit.amount), paidById, depositedOn, memo });
      } else {
        set({ paidById: myId });
      }
      setLoaded({ members, deposit });
    });

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () =>
    void run(async () => {
      await saveDeposit(client, groupId, draft, id, requestId);
      router.back();
    });

  const remove = () =>
    Alert.alert("この入金を削除しますか？", "元に戻せません。", [
      { text: "やめる", style: "cancel" },
      {
        text: "削除する",
        style: "destructive",
        onPress: () =>
          void run(async () => {
            await deleteDeposit(client, groupId, id!);
            router.back();
          }),
      },
    ]);

  return (
    <Screen title={id ? "入金を編集" : "入金を記録"} top>
      <Button title="戻る" variant="link" onPress={() => router.back()} />
      <ErrorNotice error={loading.error} onRetry={load} />
      {!loaded && !loading.error ? <ActivityIndicator color={accent} /> : null}
      {loaded ? (
        <>
          <Field
            label="金額(円)"
            value={draft.amount}
            onChangeText={(amount) => set({ amount })}
            keyboardType="number-pad"
            placeholder="10000"
          />
          <Choices
            label="入金した人"
            options={payerOptions(loaded.members, loaded.deposit?.paidBy)}
            value={draft.paidById}
            onChange={(paidById) => set({ paidById })}
          />
          <DateField
            label="日付"
            value={draft.depositedOn}
            onChange={(depositedOn) => set({ depositedOn })}
          />
          <Field
            label="メモ(任意)"
            hint="200文字まで"
            value={draft.memo}
            onChangeText={(memo) => set({ memo })}
          />
          <ErrorNotice error={error} onRetry={submit} />
          <Button title="保存する" loading={busy} onPress={submit} />
          {id ? (
            <Button title="この入金を削除" variant="link" disabled={busy} onPress={remove} />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
